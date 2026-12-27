"""Moderated volunteer profiles and non-emergency peer assistance."""
import hashlib
import os
import re
import uuid
import json
import unicodedata
from datetime import datetime, timezone, timedelta, date

IST = timezone(timedelta(hours=5, minutes=30))
TOPICS = ("Travel", "Education", "Digital access", "Equipment", "Events", "Exam scribe", "Travel companion")
SLOTS = ("Morning", "Afternoon", "Evening", "Flexible")
TASKS = {
    "Exam scribe": ("Written exam", "Entrance exam", "Recruitment exam", "Other approved exam"),
    "Travel companion": ("Railway station", "Campus or exam centre", "Appointment", "Other planned trip"),
}
LANGUAGES = ("Hindi", "English", "Other / discuss")
DURATIONS = ("Up to 2 hours", "2-4 hours", "More than 4 hours", "Flexible / discuss")
REPORT_REASONS = ("Unsafe conduct", "Harassment or discrimination", "Pressure for payment", "Did not attend", "Other safety concern")


def digest(*parts):
    return hashlib.sha256(json.dumps(parts, separators=(",", ":")).encode()).hexdigest()


def group_name(raw):
    check(isinstance(raw, str) and 1 <= len(raw) <= 64)
    value = " ".join(raw.split())
    for prefix, limit in (("City: ", 45), ("Topic: ", 40)):
        if value.startswith(prefix):
            tail = value[len(prefix):]
            check(2 <= len(tail) <= limit and all(
                unicodedata.category(ch)[0] in ("L", "M") or ch in " .’'&-" for ch in tail),
                "Use a city or topic name without personal details.")
            check(any(unicodedata.category(ch)[0] == "L" for ch in tail))
            return value
    m = re.fullmatch(r"Train ([0-9]{5}) on ([0-9]{1,2} [A-Za-z]{3} [0-9]{4})", value)
    check(m, "Open a valid city, topic or train discussion group first.")
    try:
        datetime.strptime(m.group(2), "%d %b %Y")
    except ValueError:
        raise Rejected("Choose a valid journey date.")
    return value


def report_key(request, reporter, target):
    return "r:" + digest(request, reporter, target)



def request_date(value, now):
    try:
        day = date.fromisoformat(value)
    except (ValueError, TypeError):
        raise Rejected("Choose a valid date.")
    check(now.date() <= day <= now.date()+timedelta(days=60),
          "Choose a date within the next 60 days.")
    return day.isoformat()



class Rejected(Exception):
    pass


def check(rule, reason="This action is unavailable. Refresh and check the latest status."):
    if not rule:
        raise Rejected(reason)


def text(data, name, maximum):
    raw = data.get(name)
    check(isinstance(raw, str) and 1 <= len(raw.strip()) <= maximum,
          "Fill in all required fields.")
    value = " ".join(raw.split())
    check(not re.search(r"@|https?:|www\.|(?:\d[\s().+-]*){7}", value, re.I),
          "Do not share links or contact details.")
    return value


def match(profile, request):
    return (profile and profile["status"] == "Active" and
            profile["owner"] != request["owner"] and
            profile["city"].casefold() == request["city"].casefold() and
            profile["topic"] == request["topic"] and
            (profile["slot"] == request["slot"] or "Flexible" in (profile["slot"], request["slot"])))


def board(records, sub, staff, now):
    profiles = {i["owner"]: i for i in records if i["type"] == "profile"}
    requests = [i for i in records if i["type"] == "request"]
    me = profiles.get(sub)
    seen = next((r["seen"] for r in records if r["type"] == "read" and r["owner"] == sub), "")
    result = dict(profiles=[], requests=[], reports=[], updates=[], staff=staff, now=now.isoformat())
    reports = {i["id"]:i for i in records if i["type"] == "report"}
    stats = {}
    for r in requests:
        if r["status"] == "Completed":
            entry = stats.setdefault(r["helper"], [0, []])
            entry[0] += 1
            if "rating" in r:
                entry[1].append(int(r["rating"]))

    def notify(row, label):
        result["updates"].append(dict(id=row["id"], label=label, time=row["updated"],
                                      unread=row["updated"] > seen))

    for p in profiles.values():
        mine = p["owner"] == sub
        if mine or p["status"] == "Active" or (staff and p["status"] == "In review"):
            count, ratings = stats.get(p["owner"], (0, []))
            public = {k: p[k] for k in ("alias", "city", "topic", "slot", "status")}
            public.update(id=p["id"] if staff or mine else p["public"],revision=p["updated"], mine=mine, completed=count, reviews=len(ratings),
                          average=round(sum(ratings)/len(ratings), 1) if ratings else None)
            result["profiles"].append(public)
            if mine or p["status"] == "In review":
                notify(p, ("Your volunteer profile" if mine else "Volunteer application") + " · " + p["status"])
    for report in reports.values():
        mine = report["owner"] == sub
        if not (mine or staff):
            continue
        summary = {k: report[k] for k in ("id", "topic", "reason", "status", "created", "updated", "targetRole")}
        summary["mine"] = mine
        summary["canReview"] = staff and not mine and report["target"] != sub
        if summary["canReview"] and report["targetRole"] == "Volunteer":
            target = profiles.get(report["target"])
            if target and target["owner"] != sub:
                summary["targetProfile"] = {k:target[k] for k in ("id", "alias", "status", "updated")}
        result["reports"].append(summary)
        if mine or report["status"] == "Open":
            notify(report, ("Your safety report" if mine else "Safety report awaiting review") + " · " + report["status"])
    for r in requests:
        mine = r["owner"] == sub
        assigned = r.get("helper") == sub
        expired = r["day"] < now.date().isoformat() and r["status"] == "Open"
        available = not expired and r["status"] == "Open" and match(me, r)
        if not (mine or assigned or available):
            continue
        row = {k: r[k] for k in ("id", "city", "topic", "day", "slot", "status", "updated")}
        row.update(mine=mine, assigned=assigned)
        for key in ("task", "language", "duration"):
            if key in r:
                row[key] = r[key]
        if expired:
            row["status"] = "Expired"
        if mine or assigned:
            row.update(rating=r.get("rating"), alias=r.get("alias"))
            if r.get("helper") and r["status"] != "Open":
                target = r["helper"] if mine else r["owner"]
                row["reportable"] = report_key(r["id"], sub, target) not in reports
            if r["status"] in ("Accepted", "Awaiting confirmation"):
                row["messages"] = [dict(body=m["body"], mine=m["sender"] == sub)
                                   for m in r["messages"]]
        result["requests"].append(row)
        prefix = "New match" if available else "Your request" if mine else "Your volunteering"
        notify(r, prefix + " · " + r["topic"] + " · " + row["status"] +
               (" · " + r["event"] if r.get("event") else ""))
    for key in ("requests", "updates", "reports"):
        result[key].sort(key=lambda x: x.get("updated", x.get("time")), reverse=True)
    return result


def transact(table, data, sub, staff, now):
    action = data.get("action")
    if action == "list":
        records = []
        params = {"ConsistentRead": True}
        while True:
            page = table.scan(**params)
            records.extend(page["Items"])
            if not page.get("LastEvaluatedKey"):
                break
            params["ExclusiveStartKey"] = page["LastEvaluatedKey"]
        return board(records, sub, staff, now)

    ident = data.get("id")
    if action in ("groups", "followGroup", "unfollowGroup"):
        ident = "g:" + digest(sub)
    elif action in ("register", "read"):
        ident = ("v:" if action == "register" else "n:") + hashlib.sha256(sub.encode()).hexdigest()
    elif action == "request":
        ident = str(uuid.uuid4())
    check(isinstance(ident, str) and 1 <= len(ident) <= 90)
    def lookup(key):
        return table.get_item(Key={"id": key}, ConsistentRead=True).get("Item")

    row = lookup(ident)
    version = row["version"] if row else 0
    mine = row and row["owner"] == sub
    stamp = now.isoformat()
    if action in ("groups", "followGroup", "unfollowGroup"):
        check(not row or (mine and row["type"] == "groups"))
        groups = list(row["groups"]) if row else []
        if action == "groups":
            return {"savedGroups":groups}
        name = group_name(data.get("group"))
        if action == "followGroup":
            if not any(g.casefold() == name.casefold() for g in groups):
                check(len(groups) < 25, "You can follow up to 25 groups.")
                groups.append(name)
        else:
            groups = [g for g in groups if g.casefold() != name.casefold()]
        row = dict(type="groups", owner=sub, groups=groups)
    elif action == "report":
        check(row and row["type"] == "request" and row.get("helper") and row["status"] != "Open")
        check(mine or row["helper"] == sub)
        check(data.get("revision") == row["updated"], "Request changed. Refresh before reporting.")
        reason = data.get("reason")
        check(reason in REPORT_REASONS, "Choose a listed safety concern.")
        target = row["helper"] if mine else row["owner"]
        ident = report_key(row["id"], sub, target)
        existing = lookup(ident)
        check(not existing, "This assignment has already been reported.")
        version = 0
        row = dict(type="report", owner=sub, target=target, targetRole="Volunteer" if mine else "Requester",
                   request=row["id"], topic=row["topic"], reason=reason, status="Open", created=stamp)
    elif action == "reviewReport":
        check(staff and row and row["type"] == "report" and not mine and row["target"] != sub)
        check(row["status"] == "Open" and data.get("revision") == row["updated"])
        row["status"] = "Reviewed"
    elif action in ("restrictVolunteer", "restoreVolunteer"):
        check(staff and row and row["type"] == "profile" and not mine)
        reportId = data.get("reportId")
        check(isinstance(reportId, str) and len(reportId) <= 90)
        report = lookup(reportId)
        check(report and report["type"] == "report" and report["owner"] != sub and report["target"] == row["owner"] and report["targetRole"] == "Volunteer")
        check(data.get("revision") == row["updated"], "Profile changed. Refresh before reviewing.")
        if action == "restrictVolunteer":
            check(row["status"] in ("Active", "Paused", "In review"))
            row["status"] = "Restricted"
        else:
            check(row["status"] == "Restricted")
            row["status"] = "In review"
    elif action == "read":
        seen = data.get("seen")
        check(isinstance(seen, str) and len(seen) <= 40 and seen <= stamp)
        row = dict(type="read", owner=sub, seen=max(seen, row["seen"] if row else ""))
    elif action in ("register", "request"):
        check(data.get("topic") in TOPICS and data.get("slot") in SLOTS)
        city = text(data, "city", 48)
        check(not any(c.isdigit() for c in city), "Enter only the city name.")
        base = dict(city=city, topic=data["topic"], slot=data["slot"], owner=sub)
        if action == "register":
            check(not row or (mine and row["type"] == "profile" and row["status"] != "Restricted"), "Registration unavailable. Contact support if matching was restricted.")
            alias = text(data, "alias", 32)
            row = dict(**base, type="profile", public=str(uuid.uuid4()), alias=alias, status="In review")
        else:
            check(not row)
            day = request_date(data.get("day"), now)
            row = dict(**base, type="request", day=day, status="Open", messages=[])
            for key, options in (("task", TASKS.get(data["topic"], ())),
                                 ("language", LANGUAGES if data["topic"] in TASKS else ()),
                                 ("duration", DURATIONS if data["topic"] in TASKS else ())):
                val = data.get(key, "")
                if val != "":
                    check(val in options, "Choose a listed planning preference.")
                    row[key] = val
    elif action in ("approve", "reject", "pause", "resume"):
        check(row and row["type"] == "profile")
        if action in ("approve", "reject"):
            check(staff and not mine and row["status"] == "In review")
            check(data.get("revision") == row["updated"], "Application changed. Refresh before reviewing.")
            row["status"] = "Active" if action == "approve" else "Rejected"
        else:
            check(mine and row["status"] == ("Active" if action == "pause" else "Paused"))
            row["status"] = "Paused" if action == "pause" else "Active"
    else:
        check(row and row["type"] == "request")
        state = row["status"]
        assigned = row.get("helper") == sub
        row["event"] = ""
        if action == "accept":
            profile = lookup("v:" + hashlib.sha256(sub.encode()).hexdigest())
            check(state == "Open" and match(profile, row) and row["day"] >= now.date().isoformat())
            check("revision" not in data or data["revision"] == row["updated"], "Request changed. Refresh before accepting.")
            row.update(status="Accepted", helper=sub, alias=profile["alias"])
        elif action == "reschedule":
            check(mine and state == "Open" and row["day"] >= now.date().isoformat())
            check(data.get("revision") == row["updated"], "Request changed. Refresh before editing.")
            check(data.get("slot") in SLOTS)
            row.update(day=request_date(data.get("day"), now), slot=data["slot"], event="Rescheduled")
        elif action == "release":
            check(assigned and state == "Accepted" and row["day"] >= now.date().isoformat())
            check(data.get("revision") == row["updated"], "Request changed. Refresh before releasing.")
            row.pop("helper", None)
            row.pop("alias", None)
            row.update(status="Open", messages=[], event="Volunteer released assignment")
        elif action == "message":
            check((mine or assigned) and state == "Accepted")
            check(len(row["messages"]) < 30, "This conversation has reached 30 messages.")
            row["messages"].append(dict(sender=sub, body=text(data, "body", 240)))
            row["event"] = "New message"
        elif action == "cancel":
            check((mine and state in ("Open","Accepted")) or (assigned and state=="Accepted"))
            row.update(status="Cancelled", messages=[])
        elif action == "finish":
            check(assigned and state == "Accepted" and row["day"] <= now.date().isoformat())
            row["status"] = "Awaiting confirmation"
        elif action == "confirm":
            check(mine and state == "Awaiting confirmation")
            row.update(status="Completed", messages=[])
        elif action == "reopen":
            check(mine and state == "Awaiting confirmation")
            row["status"] = "Accepted"
        elif action == "rate":
            check(mine and state == "Completed" and "rating" not in row)
            check(type(data.get("rating")) is int and 1 <= data["rating"] <= 5)
            row.update(rating=data["rating"], event="Rated")
        else:
            raise Rejected("Unknown action.")
    row.update(id=ident, updated=stamp, version=version+1)
    params = dict(ConditionExpression="attribute_not_exists(id)")
    if version:
        params = dict(ConditionExpression="#v = :v", ExpressionAttributeNames={"#v":"version"},
                      ExpressionAttributeValues={":v":version})
    table.put_item(Item=row, **params)
    return {"savedGroups":row["groups"]} if action in ("followGroup", "unfollowGroup") else {"ok":True}


def reply(code, body):
    return dict(statusCode=code, headers={"content-type":"application/json","cache-control":"no-store"},
                body=json.dumps(body, default=int))


def handler(event, context):
    import boto3
    from botocore.exceptions import ClientError
    claims = event.get("requestContext", {}).get("authorizer", {}).get("jwt", {}).get("claims", {})
    token = event.get("headers", {}).get("authorization", "").split()
    if not claims.get("sub") or claims.get("token_use") != "access" or len(token) != 2 or token[0].lower() != "bearer":
        return reply(401, {"error":"Sign in again."})
    try:
        data = json.loads(event.get("body") or "{}")
        check(isinstance(data, dict))
        cognito = boto3.client("cognito-idp")
        user = cognito.get_user(AccessToken=token[1])
        attrs = {a["Name"]: a["Value"] for a in user["UserAttributes"]}
        if attrs.get("sub") != claims["sub"] or attrs.get("email_verified") != "true":
            return reply(403, {"error":"Verify your email before using the network."})
        staff = False
        if data.get("action") in ("approve", "reject", "list", "reviewReport", "restrictVolunteer", "restoreVolunteer"):
            groups = cognito.admin_list_groups_for_user(UserPoolId=os.environ["POOL"], Username=user["Username"])
            staff = any(g["GroupName"] in ("Moderator","Administrator") for g in groups["Groups"])
        table = boto3.resource("dynamodb").Table(os.environ["TABLE"])
        return reply(200, transact(table, data, claims["sub"], staff, datetime.now(IST)))
    except Rejected as error:
        return reply(400, {"error":str(error)})
    except (TypeError, ValueError):
        return reply(400, {"error":"Check your entries."})
    except ClientError as error:
        code = error.response["Error"]["Code"]
        if code == "ConditionalCheckFailedException":
            return reply(409, {"error":"This entry has changed. Refresh before retrying."})
        if code == "NotAuthorizedException":
            return reply(401, {"error":"Sign in again."})
        return reply(503, {"error":"Service unavailable. Refresh to check the latest status."})

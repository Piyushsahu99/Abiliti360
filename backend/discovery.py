"""Member events and venue access observations."""
import os
import re
import uuid
import json
from datetime import datetime, timezone, timedelta, date

IST = timezone(timedelta(hours=5, minutes=30))
VENUE_TYPES = ("Public transport", "Hospital or clinic", "Education", "Equipment provider", "Government office", "Public toilet", "Community or NGO", "Other public venue")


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

def transact(table, data, sub, staff, now):
    action = data.get("action")
    kind = data.get("kind")
    check(kind in ("events", "map"))
    today = now.date()
    if action == "list":
        records = []
        params = {"ConsistentRead": True}
        while True:
            page = table.scan(**params)
            for item in page["Items"]:
                if item["kind"] != kind or item["status"] == "Removed":
                    continue
                mine = item["owner"] == sub
                public = item["status"] == "Published"
                if mine or public or (staff and item["status"] == "Pending"):
                    records.append(dict({k:v for k,v in item.items() if k != "owner"}, mine=mine))
            if not page.get("LastEvaluatedKey"):
                break
            params["ExclusiveStartKey"] = page["LastEvaluatedKey"]
        records.sort(key=lambda item:item["day"], reverse=kind=="map")
        return dict(rows=records, staff=staff, today=today.isoformat())

    if action == "submit":
        day = date.fromisoformat(data.get("day"))
        if kind == "events":
            check(today <= day <= today+timedelta(days=365), "Choose a date within the next year.")
            clock = data.get("time")
            check(isinstance(clock,str) and re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",clock), "Enter a valid time.")
            check(day > today or clock > now.strftime("%H:%M"), "Choose a future start time in India.")
            extra = dict(title=text(data,"title",90), time=clock, organizer=text(data,"organizer",80))
        else:
            check(today-timedelta(days=90) <= day <= today, "Use a visit date from the last 90 days.")
            extra = {}
            category = data.get("venueType", "")
            if category:
                check(category in VENUE_TYPES, "Choose a listed venue type.")
                extra["venueType"] = category
            lat, lon = data.get("latitude", ""), data.get("longitude", "")
            if lat != "" or lon != "":
                check(data.get("publicPinConsent") == "yes", "Confirm that the pin is a public venue, not a personal location.")
                check(all(isinstance(v, str) and re.fullmatch(r"[0-9]{1,3}(?:\.[0-9]{1,8})?", v) for v in (lat,lon)), "Enter both coordinates as decimal numbers.")
                y, x = float(lat), float(lon)
                check(6 <= y <= 38 and 67 <= x <= 98, "Enter public venue coordinates in the India service area.")
                extra.update(latitude=f"{y:.4f}", longitude=f"{x:.4f}")
        access = data.get("access")
        check(isinstance(access,list) and len(access)==5 and all(v in ("Yes","No","Unknown") for v in access))
        check(kind=="events" or any(v!="Unknown" for v in access), "Record at least one observation.")
        row = dict(id=str(uuid.uuid4()), owner=sub, kind=kind, status="Pending", version=1,
                   venue=text(data,"venue",100), city=text(data,"city",50), area=text(data,"area",90),
                   day=day.isoformat(), note=text(data,"note",350), access=access, **extra)
        table.put_item(Item=row, ConditionExpression="attribute_not_exists(id)")
    else:
        ident = data.get("id")
        check(isinstance(ident,str) and len(ident)==36)
        row = table.get_item(Key={"id":ident},ConsistentRead=True).get("Item")
        check(row and row["kind"]==kind and row["version"]==data.get("version"))
        mine = row["owner"] == sub
        if action in ("approve","reject"):
            check(staff and not mine and row["status"]=="Pending")
            if action=="approve" and kind=="events":
                check(row["day"]+"T"+row["time"] > now.strftime("%Y-%m-%dT%H:%M"), "Event has started. Decline it instead.")
            row["status"]="Published" if action=="approve" else "Declined"
        elif action=="remove":
            check(mine or (staff and row["status"]=="Published"))
            row={k:row[k] for k in ("id","version","kind","owner")}
            row.update(status="Removed", day=today.isoformat())
        else:
            raise Rejected("Unknown action.")
        version=row["version"]
        row["version"]=version+1
        table.put_item(Item=row,ConditionExpression="#v = :v",ExpressionAttributeNames={"#v":"version"},
                       ExpressionAttributeValues={":v":version})
    return {"ok":True}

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
            return reply(403, {"error":"Verify your email before sharing listings."})
        staff = False
        if data.get("action") in ("approve", "reject", "list", "remove"):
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

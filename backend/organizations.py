"""One organization per member. Versioned moderation and opportunity publication."""
import os
import re
import uuid
import json
from datetime import datetime, timezone, timedelta, date

IST = timezone(timedelta(hours=5, minutes=30))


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

import hashlib
from urllib.parse import urlsplit

def link(data):
    url=data.get("url")
    check(isinstance(url,str) and len(url)<=400 and url.startswith("https://") and
          not re.search(r"[\s\\\x00-\x1f]",url),"Enter an HTTPS website.")
    host=urlsplit(url).netloc.lower()
    check(re.fullmatch(r"(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,24}",host),
          "Use a public website without credentials or port numbers.")
    return url

def transact(table,data,sub,staff,now):
    action=data.get("action")
    key=hashlib.sha256(sub.encode()).hexdigest()
    today=now.date().isoformat()
    if action=="list":
        # No scope is the original API contract for older clients.
        scope = data.get("scope", "legacy")
        check(scope in ("mine", "published", "moderation", "legacy"))
        cursor = data.get("cursor")
        rows = []
        if cursor is not None:
            check(scope in ("published", "moderation") and isinstance(cursor, str)
                  and re.fullmatch("[a-f0-9]{64}", cursor), "Invalid page. Refresh and try again.")
        if scope == "mine":
            # Ignore any supplied id. The key comes only from the authenticated subject.
            row = table.get_item(Key={"id": key}, ConsistentRead=True).get("Item")
            if row and row["status"] != "Closed":
                rows.append(dict(row, mine=True))
            return dict(rows=rows, staff=staff, today=today)
        if scope == "moderation" and not staff:
            return dict(rows=[], staff=False, today=today)
        params = {"ConsistentRead": True}
        if scope != "legacy":
            params["Limit"] = 25
            if cursor:
                params["ExclusiveStartKey"] = {"id": cursor}
        while True:
            page = table.scan(**params)
            for row in page["Items"]:
                if row["status"] == "Closed":
                    continue
                mine = row["id"] == key
                if scope != "published" and (staff or mine):
                    rows.append(dict(row, mine=mine))
                elif row["status"] == "Approved":
                    listings = [{k: x[k] for k in ("id", "title", "details", "category", "url", "until", "status")}
                                for x in row["listings"] if x["status"] == "Approved" and x["until"] >= today]
                    if listings:
                        public = {k: row[k] for k in ("id", "name", "city", "category", "url", "status", "version")}
                        rows.append(dict(public, listings=listings, mine=mine))
            next_key = page.get("LastEvaluatedKey")
            if scope != "legacy":
                return dict(rows=rows, staff=staff, today=today, cursor=next_key["id"] if next_key else None)
            if not next_key:
                break
            params["ExclusiveStartKey"] = next_key
        return dict(rows=rows,staff=staff,today=today)
    ident=key if action=="register" else data.get("id")
    check(isinstance(ident,str) and len(ident)==64)
    row=table.get_item(Key={"id":ident},ConsistentRead=True).get("Item")
    version=row["version"] if row else 0
    mine=ident==key
    if action=="register":
        check(not row or row["status"] in ("Declined","Closed"))
        category=data.get("category")
        check(category in ("NGO","College","Employer","Community group"))
        row=dict(id=key,name=text(data,"name",80),city=text(data,"city",50),url=link(data),
                 category=category,status="Pending",listings=[])
    else:
        check(row and row["status"]!="Closed" and data.get("version")==version)
        items=row["listings"]
        item=next((x for x in items if x["id"]==data.get("item")),None)
        if action=="close":
            check(mine)
            row=dict(id=ident,status="Closed")
        elif action=="post":
            check(mine and row["status"]=="Approved")
            check(len(items)<40,"Remove old listings before adding more.")
            category=data.get("category")
            check(category in ("Scholarships","Schemes","Free learning","Equipment camps","Hackathons","Job fairs","Campaigns","Jobs"))
            end=date.fromisoformat(data.get("until"))
            check(now.date()<=end<=now.date()+timedelta(days=365),"Choose a deadline within one year.")
            url=link(data)
            check(urlsplit(url).hostname==urlsplit(row["url"]).hostname,"Use the same website host as your organization.")
            check(not any(x["url"]==url for x in items),"This link is already listed.")
            items.append(dict(id=str(uuid.uuid4()),title=text(data,"title",100),details=text(data,"details",350),
                              url=url,category=category,until=end.isoformat(),status="Pending",reports=[]))
        elif action=="withdraw":
            check(mine and item)
            items.remove(item)
        elif action=="report":
            reason=data.get("reason")
            check(not mine and row["status"]=="Approved" and item and item["status"]=="Approved" and item["until"]>=today)
            check(reason in ("Incorrect details","Suspicious link","Access issue"))
            if reason not in item["reports"]:
                item["reports"].append(reason)
        else:
            check(staff and not mine)
            check("item" not in data or item)
            target=item or row
            if action in ("approve","reject"):
                check(target["status"]=="Pending" and (not item or row["status"]=="Approved"))
                if item and action=="approve":
                    check(item["until"]>=today,"Deadline passed. Decline the listing.")
                target["status"]="Approved" if action=="approve" else "Declined"
            elif action=="dismiss":
                check(item and item["reports"])
                item["reports"]=[]
            elif action=="remove":
                check(target["status"]=="Approved")
                target["status"]="Suspended"
                if item:
                    item["reports"]=[]
            elif action=="restore":
                check(target["status"]=="Suspended" and (not item or row["status"]=="Approved"))
                target["status"]="Approved"
            else:
                raise Rejected("Unknown action.")
    row["version"]=version+1
    params=dict(ConditionExpression="attribute_not_exists(id)")
    if version:
        params=dict(ConditionExpression="#v = :v",ExpressionAttributeNames={"#v":"version"},ExpressionAttributeValues={":v":version})
    table.put_item(Item=row,**params)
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
        if data.get("action") in ("approve", "reject", "list", "remove", "restore", "dismiss"):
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

"""A single private board per owner. No delegated account access."""
import hashlib
import json
import os
import secrets
from datetime import datetime, timezone, timedelta, date

IST = timezone(timedelta(hours=5, minutes=30))
TASKS = ("Check in", "Plan transport", "Review forms", "Collect supplies", "Prepare for a visit")


class Rejected(Exception):
    pass


def check(ok, message="Refresh to check your connection and try again."):
    if not ok:
        raise Rejected(message)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def transact(table, data, sub, now):
    action = data.get("action")
    me = digest(sub)
    stamp = int(now.timestamp())
    output = {"today": now.date().isoformat(), "boards": []}
    if action in ("list", "join"):
        args = {"ConsistentRead": True}
        while True:
            page = table.scan(**args)
            for row in page["Items"]:
                if row["expires"] <= stamp:
                    continue
                if action == "join":
                    if row.get("invite") == digest(str(data.get("code"))) and row["id"] != me:
                        row = row.copy()
                        row.pop("invite")
                        row["helper"] = me
                        output["code"] = secrets.token_hex(8)
                        row["verify"] = digest(output["code"])
                        save(table, row)
                        return output
                elif me in (row["id"], row.get("helper")):
                    output["boards"].append(dict(
                        id=row["id"], version=row["version"], owner=row["id"] == me,
                        state="Invite" if "invite" in row else "Confirm" if "verify" in row else "Active",
                        expires=row["expires"], tasks=row["tasks"], label=row["label"]))
            if "LastEvaluatedKey" not in page:
                break
            args["ExclusiveStartKey"] = page["LastEvaluatedKey"]
        check(action == "list", "This invite is invalid, used or expired.")
        return output

    key = me if action == "invite" else data.get("id")
    check(isinstance(key, str) and len(key) == 64)
    row = table.get_item(Key={"id": key}, ConsistentRead=True).get("Item")
    if action == "invite":
        check(not row or row["expires"] <= stamp)
        output["code"] = secrets.token_hex(12)
        row = dict(id=me, expires=stamp+1800, invite=digest(output["code"]),
                   tasks=[], label=secrets.token_hex(3), version=row["version"] if row else 0)
    else:
        check(row and row["expires"] > stamp and me in (key, row.get("helper"))
              and row["label"] == data.get("label") and row["version"] == data.get("version"))
        if action == "end":
            row = dict(id=key, version=row["version"], expires=stamp)
        elif action == "confirm":
            check(me == key and row.get("verify") == digest(str(data.get("code"))),
                  "Check the return code with your caregiver.")
            row.pop("verify")
            row["expires"] = stamp + 90*86400
        else:
            check("helper" in row and "verify" not in row)
            tasks = row["tasks"]
            if action == "add":
                title = data.get("title")
                due = date.fromisoformat(data["due"] if "due" in data else "")
                check(me == key and title in TASKS and now.date() <= due <= datetime.fromtimestamp(row["expires"], IST).date(),
                      "Choose a day within the sharing period.")
                check(len(tasks) < 30, "Remove a task first. Each board holds 30 tasks.")
                tasks.append(dict(title=title, due=due.isoformat(), done=False, key=secrets.token_hex(8)))
                tasks.sort(key=lambda t: t["due"])
            else:
                task = next((t for t in tasks if t["key"] == data.get("task")), None)
                check(task)
                if action == "toggle":
                    task["done"] = not task["done"]
                else:
                    check(action == "remove" and me == key)
                    tasks.remove(task)
    save(table, row)
    return output


def save(table, row):
    version = row["version"]
    params = dict(ConditionExpression="attribute_not_exists(id)")
    if version:
        params = dict(ConditionExpression="#v = :v", ExpressionAttributeNames={"#v": "version"},
                      ExpressionAttributeValues={":v": version})
    row["version"] += 1
    table.put_item(Item=row, **params)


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
            return reply(403, {"error":"Verify your email before sharing tasks."})
        table = boto3.resource("dynamodb").Table(os.environ["TABLE"])
        return reply(200, transact(table, data, claims["sub"], datetime.now(IST)))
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

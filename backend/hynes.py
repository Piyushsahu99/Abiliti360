"""Cognito-authorized public practice exercises. No transcript, profile or account is sent to AgentCore."""
import json
import os
import re
import time
import uuid
import boto3
from botocore.config import Config

db = boto3.client("dynamodb")
cache = {}


def reply(status, text=""):
    return {"statusCode": status, "headers": {"cache-control": "no-store",
            "content-type": "application/json"}, "body": json.dumps(
                {"provider": "ergo", "answer": text} if status == 200 else {})}


def generate(task, language):
    client = boto3.client("bedrock-agentcore", config=Config(
        connect_timeout=2, read_timeout=21, retries={"total_max_attempts": 1}))
    prompt = f"Use the {task} skill. In {language}, create a short exercise. {TASKS[task]}"
    response = client.invoke_harness(harnessArn=os.environ["HARNESS"],
        runtimeSessionId=str(uuid.uuid4()),
        messages=[{"role": "user", "content": [{"text": prompt}]}])
    text, complete = "", False
    for event in response["stream"]:
        if any(key.lower().endswith(("exception","error")) for key in event):
            raise ValueError("Agent unavailable")
        if "messageStart" in event:
            text, complete = "", False
        text += event.get("contentBlockDelta", {}).get("delta", {}).get("text", "")
        if "messageStop" in event:
            complete = event["messageStop"].get("stopReason") == "end_turn"
    text = text.strip()
    if not complete or not 1 <= len(text) <= 1500 or re.search(
            r"https?:|www\.|@|[<>]|(?:\d[\s.-]*){6}|\b\w+\.(?:com|in|org|net)\b", text, re.I):
        raise ValueError("Invalid answer")
    return text


def handler(event, context):
    claims = event.get("requestContext",{}).get("authorizer",{}).get("jwt",{}).get("claims",{})
    if claims.get("token_use")!="access" or not claims.get("sub"):
        return reply(401)
    try:
        body=event.get("body","")
        if not isinstance(body,str) or len(body)>128 or event.get("isBase64Encoded"):
            return reply(400)
        data=json.loads(body)
        if not isinstance(data,dict) or set(data)!={"agent","lang"}:
            return reply(400)
        task,lang=data["agent"],data["lang"]
        if not isinstance(task,str) or task not in TASKS or lang not in ("en","hi"):
            return reply(400)
    except (TypeError,ValueError):
        return reply(400)
    key=(task,lang)
    if key in cache and cache[key][0]>time.monotonic():
        return reply(200,cache[key][1])
    day=int(time.time())//86400
    try:
        for name,limit in [("member:"+claims["sub"],4),("all",30)]:
            db.update_item(TableName=os.environ["TABLE"],Key={"id":{"S":f"{day}:{name}"}},
                UpdateExpression="SET expires = :expiry ADD hits :one",
                ConditionExpression="attribute_not_exists(hits) OR hits < :limit",
                ExpressionAttributeValues={":one":{"N":"1"},":limit":{"N":str(limit)},
                                           ":expiry":{"N":str((day+2)*86400)}})
        text=generate(task,"Hindi in Devanagari" if lang=="hi" else "English")
        cache[key]=(time.monotonic()+1800,text)
        return reply(200,text)
    except db.exceptions.ConditionalCheckFailedException:
        return reply(429)
    except Exception:
        return reply(503)

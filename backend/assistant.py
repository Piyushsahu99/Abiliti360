"""The stack generator appends GUIDES from the public app catalogue."""
import http.client
import json
import os
import time

import boto3
from botocore.config import Config

gemini = os.environ.get("GEMINI_PARAMETER")
config = Config(connect_timeout=2, read_timeout=7, retries={"total_max_attempts": 1})
if gemini:
    secrets = boto3.client("ssm", config=config)
else:
    runtime = boto3.client("bedrock-runtime", region_name=os.environ["MODEL_REGION"],
                           config=config)
db = boto3.client("dynamodb")


def reply(status, answer=""):
    return {"statusCode": status, "headers": {"cache-control": "no-store",
            "content-type": "application/json"}, "body": json.dumps({"answer": answer})}


def reserve(key, limit, day):
    db.update_item(
        TableName=os.environ["TABLE"], Key={"id": {"S": f"{day}:{key}"}},
        UpdateExpression="SET expires = :expiry ADD hits :one",
        ConditionExpression="attribute_not_exists(hits) OR hits < :limit",
        ExpressionAttributeValues={":one": {"N": "1"}, ":limit": {"N": str(limit)},
                                   ":expiry": {"N": str((day + 2) * 86400)}})


def generate(prompt):
    if not gemini:
        result = runtime.converse(modelId="amazon.nova-lite-v1:0",
            messages=[{"role": "user", "content": [{"text": prompt}]}],
            inferenceConfig={"maxTokens": 320, "temperature": 0})
        if result.get("stopReason") != "end_turn":
            return ""
        return result["output"]["message"]["content"][0]["text"].strip()

    param = secrets.get_parameter(Name=gemini, WithDecryption=True)["Parameter"]
    if param["Type"] != "SecureString" or not param["Value"].strip():
        return ""
    payload = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
               "generationConfig": {"maxOutputTokens": 640,
                                    "thinkingConfig": {"thinkingLevel": "minimal"}}}
    conn = http.client.HTTPSConnection("generativelanguage.googleapis.com", timeout=8)
    try:
        conn.request("POST", "/v1beta/models/gemini-3.1-flash-lite:generateContent",
                     body=json.dumps(payload),
                     headers={"Content-Type": "application/json",
                              "x-goog-api-key": param["Value"].strip()})
        response = conn.getresponse()
        if response.status != 200:
            return ""
        candidate = json.loads(response.read(65536))["candidates"][0]
        if candidate.get("finishReason") != "STOP":
            return ""
        return "".join(part.get("text", "") for part in candidate["content"]["parts"]
                       if not part.get("thought")).strip()
    finally:
        conn.close()


def handler(event, context):
    claims = event.get("requestContext", {}).get("authorizer", {}).get("jwt", {}).get("claims", {})
    if claims.get("token_use") != "access" or not claims.get("sub"):
        return reply(401)
    try:
        raw = event.get("body", "")
        if len(raw) > 256 or event.get("isBase64Encoded"):
            return reply(400)
        data = json.loads(raw)
        if not isinstance(data, dict) or set(data) != {"topics", "lang"}:
            return reply(400)
        ids, lang = data["topics"], data["lang"]
        if (lang not in ("en", "hi") or not isinstance(ids, list) or not 1 <= len(ids) <= 3
                or not all(isinstance(i, str) and i in GUIDES for i in ids)):
            return reply(400)
    except (ValueError, TypeError):
        return reply(400)
    try:
        day = int(time.time()) // 86400
        reserve("member:" + claims["sub"], 10, day)
        reserve("total", 100, day)
        language = "Hindi in Devanagari" if lang == "hi" else "English"
        prompt = (f"Write a short numbered action plan in plain {language} for a screen reader. "
                  "Use only the following Abiliti360 guides. Keep warnings. Do not add links, "
                  "dates, contacts, eligibility decisions or medical advice. Under 80 words.\n"
                  + "\n".join(GUIDES[i] for i in ids))
        answer = generate(prompt)
        if not answer or len(answer) > 1500:
            return reply(503)
        return reply(200, answer)
    except db.exceptions.ConditionalCheckFailedException:
        return reply(429)
    except Exception:
        return reply(503)

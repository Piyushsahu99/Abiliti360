import json
import os
import subprocess
import sys
from unittest.mock import MagicMock, patch

template = json.loads(subprocess.check_output(["node","backend/rental-stack.mjs","--assistant"]))
src = template["Resources"]["Service"]["Properties"]["Code"]["ZipFile"]
sdk, config = MagicMock(), MagicMock()
db, runtime = MagicMock(), MagicMock()
db.exceptions.ConditionalCheckFailedException = PermissionError
sdk.client.side_effect = [runtime, db]
with patch.dict(sys.modules, {"boto3": sdk, "botocore.config": config}), patch.dict(
        os.environ, MODEL_REGION="us-west-2", TABLE="counts"):
    app = {}
    exec(src, app)
assert sdk.client.call_args_list[0].kwargs["region_name"] == "us-west-2"
os.environ["TABLE"] = "counts"
handler = app["handler"]
assert handler({}, None)["statusCode"] == 401
event = {"requestContext":{"authorizer":{"jwt":{"claims":{"sub":"member123","token_use":"access"}}}}}
def ask(**params):
    return handler(dict(event, body=json.dumps(params)), None)["statusCode"]
assert ask(topics=["work"], lang="hi", text="Private") == 400
assert ask(topics=["other"], lang="hi") == 400
assert ask(topics=["work"], lang="unknown") == 400
runtime.converse.assert_not_called()
runtime.converse.return_value = {"stopReason":"end_turn","output":{"message":{"content":[{"text":"Example"}]}}}
assert ask(topics=["work","fund"],lang="hi") == 200
prompt = runtime.converse.call_args.kwargs["messages"][0]["content"][0]["text"]
assert "Hindi" in prompt and "member123" not in prompt and "study funding" in prompt
assert db.update_item.call_count == 2
runtime.converse.side_effect = Exception("Operation not allowed")
assert ask(topics=["rail"],lang="en") == 503
db.update_item.side_effect = PermissionError
assert ask(topics=["trust"],lang="en") == 429
assert runtime.converse.call_count == 2
print("Region, auth, topic validation, privacy, language, failure and rate limits passed")

gem = json.loads(subprocess.check_output(["node", "backend/rental-stack.mjs", "--gemini"]))
assert "bedrock:InvokeModel" not in json.dumps(gem)
ssm = MagicMock()
sdk.client.side_effect = [ssm, db]
db.update_item.side_effect = None
with patch.dict(sys.modules, {"boto3": sdk, "botocore.config": config}), patch.dict(
        os.environ, GEMINI_PARAMETER="/abiliti360/gemini/api-key", TABLE="counts"):
    app = {}
    exec(gem["Resources"]["Service"]["Properties"]["Code"]["ZipFile"], app)
    handler = app["handler"]
    with patch("http.client.HTTPSConnection") as connection:
        ssm.get_parameter.return_value = {"Parameter": {"Type": "String", "Value": "unsafe"}}
        assert ask(topics=["work"], lang="en") == 503
        connection.assert_not_called()
        ssm.get_parameter.return_value = {"Parameter": {"Type": "SecureString", "Value": "fake-key"}}
        response = connection.return_value.getresponse.return_value
        response.status = 200
        candidate = {"finishReason": "STOP", "content": {"parts": [
            {"thought": True, "text": "hidden"}, {"text": "Example"}]}}
        response.read.return_value = json.dumps({"candidates": [candidate]})
        assert ask(topics=["work"], lang="hi") == 200
        count = db.update_item.call_count
        assert ask(topics=["work","work"], lang="hi") == 200
        assert connection.return_value.request.call_count == 1 and db.update_item.call_count == count
        request = connection.return_value.request.call_args
        assert "fake-key" not in str(request.args) + request.kwargs["body"]
        assert request.kwargs["headers"]["x-goog-api-key"] == "fake-key"
        assert "member123" not in request.kwargs["body"] and "Hindi" in request.kwargs["body"]
        assert app["generate"]("public") == "Example"
        context = [{"question":"What is Braille?", "answer":"A tactile writing system."}]
        chat = dict(question="Explain with an example", context=context, lang="hi", adultConsent=True)
        for bad in [dict(adultConsent=False),dict(context=context*3),dict(question="नंबर ९८७६५४३२१०"),
                    dict(question="a@example.org"),dict(context=[{"question":"hello","answer":"12345"}]),
                    dict(question="x"*1201),dict(profile="private")]:
            assert ask(**{**chat, **bad}) == 400
        assert ask(**chat)==200
        calls = connection.return_value.request.call_count
        assert ask(**chat)==200 and connection.return_value.request.call_count == calls+1
        msg=json.loads(connection.return_value.request.call_args.kwargs["body"])
        assert [m["role"] for m in msg["contents"]]==["user","model","user"]
        assert "Hindi" in msg["systemInstruction"]["parts"][0]["text"]
        assert "member123" not in json.dumps(msg)
        for bad in [{"exercise":"unknown"}, {"exercise":[]}, {"exercise":"skills","profile":"x"}]:
            assert ask(**bad, lang="en") == 400
        for topic in ("career","skills","mobility","benefits","travel"):
            for lang in ("en","hi"):
                calls = connection.return_value.request.call_count
                assert ask(exercise=topic, lang=lang) == 200
                assert ask(exercise=topic, lang=lang) == 200
                assert connection.return_value.request.call_count == calls + 1
                body = connection.return_value.request.call_args.kwargs["body"]
                assert app["EXERCISES"][topic] in body and "member123" not in body
        candidate["finishReason"] = "SAFETY"
        response.read.return_value = json.dumps({"candidates": [candidate]})
        assert ask(topics=["fund"], lang="en") == 503
        app["summaries"][("hi", ("work",))] = (0, "expired")
        response.status = 429
        assert ask(topics=["work"], lang="hi") == 503
        connection.return_value.request.side_effect = TimeoutError
        assert ask(topics=["rail"], lang="en") == 503
print("Gemini secret handling, public prompts, safety, quota and timeout passed")

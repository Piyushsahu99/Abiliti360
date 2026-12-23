"""Offline checks for the packaged Hynes entry point and IAM boundaries."""
import json
import os
import subprocess
import sys
from unittest.mock import MagicMock, patch

stack=json.loads(subprocess.check_output(["node","backend/hynes-stack.mjs"]))
r=stack["Resources"]
assert r["Route"]["Properties"]["AuthorizationType"]=="JWT"
assert r["Route"]["Properties"]["RouteKey"]=="POST /hynes"
h=r["Hynes"]["Properties"]
assert h["AllowedTools"]==["@builtin/read"] and h["Memory"]=={"Disabled":{}}
assert h["Model"]["BedrockModelConfig"]["ModelId"]=="us.amazon.ergo-1.0"
sdk=MagicMock()
db=MagicMock()
db.exceptions.ConditionalCheckFailedException=PermissionError
agent=MagicMock()
sdk.client.side_effect=lambda name,**kwargs:db if name=="dynamodb" else agent
os.environ.update(TABLE="quota",HARNESS="test")
app={}
with patch.dict(sys.modules,{"boto3":sdk,"botocore.config":MagicMock()}):
    exec(r["Service"]["Properties"]["Code"]["ZipFile"],app)
assert set(app["TASKS"])=={x["Git"]["Path"].split("/")[1] for x in h["Skills"]}
handler=app["handler"]
def ask(**kw):
    return handler({"requestContext":{"authorizer":{"jwt":{"claims":{"sub":"private-id","token_use":"access"}}}},
                    "body":json.dumps(kw)},None)["statusCode"]
def response(text,reason="end_turn"):
    agent.invoke_harness.return_value={"stream":[
        {"messageStart":{"role":"assistant"}},
        {"contentBlockDelta":{"delta":{"text":text}}},
        {"messageStop":{"stopReason":reason}}]}
assert handler({},None)["statusCode"]==401
assert ask(agent="career",lang="hi",question="private")==400
assert ask(agent="foo",lang="en")==400
assert ask(agent="skills",lang="it")==400
agent.invoke_harness.assert_not_called()
response("Practice a keyboard test.")
assert ask(agent="skills",lang="en")==200
assert ask(agent="skills",lang="en")==200
assert agent.invoke_harness.call_count==1 and db.update_item.call_count==2
assert "private-id" not in str(agent.invoke_harness.call_args)
response("Visit https://untrusted.example")
assert ask(agent="career",lang="hi")==503
response("partial","max_tokens")
assert ask(agent="travel",lang="en")==503
db.update_item.side_effect=PermissionError
assert ask(agent="mobility",lang="en")==429
print("Hynes packaged Lambda passed auth, tool boundaries, privacy, cache, output and quota checks.")

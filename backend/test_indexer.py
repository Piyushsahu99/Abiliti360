"""Run the actual packaged worker without network or AWS credentials."""
import json
import os
import subprocess
import sys
from unittest.mock import MagicMock, patch

template=json.loads(subprocess.check_output(["node","backend/index-stack.mjs"]))
source=template["Resources"]["Service"]["Properties"]["Code"]["ZipFile"]
app={"__file__":"index.py"}
with patch.dict(sys.modules,boto3=MagicMock()),patch.dict(os.environ,TABLE="test"):
    exec(source,app)
table=app["table"]
rows={}
table.put_item.side_effect=lambda Item: rows.update({Item["id"]: Item})
table.get_item.side_effect=lambda Key: {"Item": rows.get(Key["id"])}
job={"title":"Support","location":{"name":"Remote India"}}
url="https://job-boards.greenhouse.io/twilio/jobs/12"
def fetch(url_requested):
    assert url_requested.startswith("https://boards-api.greenhouse.io/v1/boards/")
    return json.dumps(dict(jobs=[dict(job,absolute_url=u) for u in (
        url,url,"http://bad.invalid",url+"?redirect=bad",url.replace(".io/",".io.bad/"))]))
app["fetch"]=fetch
app["programme_rows"]=lambda: [{"title":"Test","url":"https://depwd.gov.in/en/test/"}]
run=lambda event:app["handler"](event,None)
read=lambda:json.loads(run({"routeKey":"GET /index"})["body"])
assert run({"routeKey":"POST /index","body":'{"task":"refresh"}'})["statusCode"]==404
assert not rows
assert run({"task":"refresh"})["Twilio"]==1
assert set(read())=={"Twilio","DEPwD"}
assert read()["Twilio"]["items"][0]["url"]==url
app["fetch"]=lambda _: '{}'
assert run({"task":"refresh"})["Twilio"]=="KeyError"
assert "Twilio" in read()
rows["Twilio"]["checked"]-=72*3600
assert "Twilio" not in read()
print("Packaged index passed trigger isolation, allowed paths, deduplication, failed refresh and expiry.")

"""The stack bundles the same parsers as the offline editor commands."""
import boto3
import os

table = boto3.resource("dynamodb").Table(os.environ["TABLE"])
sources = [*BOARDS, "DEPwD", *INCLUSIVE_SOURCES]


def refresh_one(source):
    try:
        now = int(time.time())
        if source == "DEPwD":
            rows = programme_rows()
        elif source in INCLUSIVE_SOURCES:
            rows = inclusive_rows(source)
        else:
            rows = collect(source)["items"]
        rows = [r for r in rows if 0 < len(r["title"]) <= 180 and len(r["url"]) <= 300
                and not re.search(r'[<>\x00-\x1f\u202a-\u202e]', r["title"] + r.get("area", ""))]
        if not rows and source not in INCLUSIVE_SOURCES:
            raise ValueError("No valid items")
        payload = json.dumps(rows[:300], ensure_ascii=False)
        if len(payload.encode()) > 380000:
            raise ValueError("Oversize")
        table.put_item(Item=dict(id=source, payload=payload, checked=now))
        return source, len(rows[:300])
    except Exception as error:
        return source, type(error).__name__


def handler(event, context):
    if event == {"task": "refresh"}:
        with ThreadPoolExecutor(max_workers=5) as workers:
            return dict(workers.map(refresh_one, sources))
    if event.get("routeKey") != "GET /index":
        return {"statusCode": 404}
    batches = {}
    for source in sources:
        row = table.get_item(Key={"id": source}).get("Item")
        if row and 0 <= time.time() - int(row["checked"]) < 72*3600:
            batches[source] = dict(checked=int(row["checked"]), items=json.loads(row["payload"]))
    return {"statusCode": 200, "headers": {"content-type": "application/json",
            "cache-control": "public, max-age=300"}, "body": json.dumps(batches, ensure_ascii=False)}

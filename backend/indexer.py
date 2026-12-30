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
        # Return only fixed labels, never remote messages, links, or response bodies.
        reason = type(error).__name__
        if isinstance(error, HTTPError):
            stage = "robots" if urlsplit(error.url or "").path == "/robots.txt" else "feed"
            reason = f"{stage} HTTP {error.code}"
        elif type(error) is ValueError and str(error) in {
            "Response exceeds limit", "No matching board links or locations", "No valid items",
            "Board layout changed", "Organiser layout changed", "Unexpected course session",
            "Source does not permit bounded crawling", "Oversize",
            "Missing or ambiguous date; retain previous snapshot",
            "Malformed structured source; retain previous snapshot",
        }:
            reason = str(error)
        return source, reason


def refresh_group(group):
    return [refresh_one(source) for source in group]


def handler(event, context):
    if event == {"task": "refresh"}:
        # The two DEPwD sources share a host, so fetch them serially.
        groups = [[source] for source in sources if source not in ("DEPwD", "DEPwD notices")]
        groups.append(["DEPwD", "DEPwD notices"])
        with ThreadPoolExecutor(max_workers=len(groups)) as workers:
            return dict(row for group in workers.map(refresh_group, groups) for row in group)
    if event.get("routeKey") != "GET /index":
        return {"statusCode": 404}
    batches = {}
    for source in sources:
        row = table.get_item(Key={"id": source}).get("Item")
        if row and 0 <= time.time() - int(row["checked"]) < 72*3600:
            batches[source] = dict(checked=int(row["checked"]), items=json.loads(row["payload"]))
    return {"statusCode": 200, "headers": {"content-type": "application/json",
            "cache-control": "public, max-age=300"}, "body": json.dumps(batches, ensure_ascii=False)}

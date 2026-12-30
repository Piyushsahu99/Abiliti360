"""One conditional write per listing serialises concurrent approvals."""
from datetime import date, datetime, timedelta, timezone
import json
import re
import uuid
import os

IST = timezone(timedelta(hours=5, minutes=30))
BLOCKING = ("Approved", "Collected", "Return requested")
ACTIVE = ("Pending",) + BLOCKING
PERSONAL = ("neck", "lumbar", "back", "hearing", "knee", "wrist")
SHAPES = ("scooter", "rollator", "bed", "chair", "walker", "cane", "crutch", "ramp", "hearing", "stretcher","power","glasses","braille","neck","lumbar","back","knee","wrist","commode","transfer",
          "magnifier", "display", "board", "switch", "keyboard", "alert", "rail", "seat", "cushion", "clock", "loop", "cutlery","other")


class Rejected(Exception):
    pass


def check(rule, reason="This action is unavailable. Refresh the list and try again."):
    if not rule:
        raise Rejected(reason)


def field(data, key, limit):
    value = data.get(key)
    check(isinstance(value, str) and 0 < len(value.strip()) <= limit,
          "Complete all required fields.")
    check(not re.search(r"@|https?:|www\.|(?:\d[\s().+-]*){7}", value, re.I),
          "Leave out contact details and links.")
    return value.strip()


def period(data, today, maximum):
    try:
        start, end = (date.fromisoformat(data[k]) for k in ("start", "end"))
    except (TypeError, KeyError, ValueError):
        raise Rejected("Choose valid start and end dates.")
    check(today <= start <= end <= today + timedelta(days=365) and
          (end-start).days < maximum, f"Select up to {maximum} days within the next year.")
    return dict(start=start.isoformat(), end=end.isoformat())


def overlap(a, b):
    return a["start"] <= b["end"] and b["start"] <= a["end"]


def picture(data):
    import base64, binascii
    image = data.get("photo", "")
    if not image:
        return {}
    check(isinstance(image, str) and len(image) <= 64000 and image.startswith("data:image/jpeg;base64,"))
    try:
        raw = base64.b64decode(image.split(",", 1)[1], validate=True)
    except (ValueError, binascii.Error):
        raise Rejected("Invalid photo.")
    check(raw.startswith(b"\xff\xd8\xff") and raw.endswith(b"\xff\xd9"))
    # Only accept small baseline or progressive JPEGs without private EXIF metadata.
    offset = 2
    dimensions = False
    while offset + 4 <= len(raw):
        check(raw[offset] == 255, "Invalid JPEG header.")
        tag = raw[offset + 1]
        size = int.from_bytes(raw[offset+2:offset+4], "big")
        check(2 <= size <= len(raw)-offset-2 and tag not in (0xe1, 0xed, 0xfe), "Remove photo metadata.")
        if tag in (0xc0, 0xc2):
            check(size >= 8 and all(0 < int.from_bytes(raw[i:i+2], "big") <= 640
                                    for i in (offset+5,offset+7)), "Photo is too large.")
            dimensions = True
        if tag == 0xda:
            break
        offset += 2 + size
    check(dimensions and raw[offset:offset+2] == b"\xff\xda", "Invalid equipment photo.")
    return dict(photo=image)


def shop_url(value):
    from urllib.parse import urlsplit
    check(isinstance(value, str) and len(value) <= 500 and re.fullmatch(
        r"https://(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,24}(?:/[a-zA-Z0-9_./?&=%+~-]*)?", value),
        "Use a full HTTPS product page without a short link.")
    host = urlsplit(value).hostname
    check(not host.endswith((".local", ".internal", ".localhost")) and "xn--" not in host)
    return host


def contribution(item, data, sub, staff, today):
    a = data["action"]
    if a in ("donate", "suggest"):
        check(data.get("consent") is True and data.get("shape") in SHAPES)
        row = dict(id=str(uuid.uuid4()), owner=sub, status="Submitted", bookings=[],
                   kind=a, shape=data["shape"], title=field(data,"title",80), **picture(data))
        if a == "suggest":
            shop_url(data.get("url"))
            row.update(url=data["url"], brand=field(data,"brand",60))
        else:
            check(data.get("condition") in ("New","Like new","Good","Used","Needs repair"))
            check(data["shape"] not in PERSONAL or data["condition"]=="New",
                  "Only new personal supports and hearing devices can be donated.")
            row.update(city=field(data,"city",60), area=field(data,"area",60), condition=data["condition"])
        return row
    own = item["owner"] == sub
    state = item["status"]
    donation = item["kind"] == "donate"
    if a in ("withdrawOffer","refuseOffer"):
        check((own if a=="withdrawOffer" else staff) and state in ("Submitted","Proposed","Confirmed","Published"))
        for key in ("photo","point","area","url","affiliate"):
            item.pop(key,None)
        item["status"]="Withdrawn" if own else "Declined"
    elif not donation:
        check(a=="approveProduct" and staff and not own and state=="Submitted" and data.get("checked") is True)
        if data.get("affiliate"):
            check(shop_url(data["affiliate"])==shop_url(item["url"]), "Affiliate URL must use the reviewed seller domain.")
            item["affiliate"]=data["affiliate"]
        item["status"]="Published"
    elif a=="propose":
        check(staff and not own and state in ("Submitted","Proposed"))
        item.update(point=field(data,"point",120),status="Proposed")
    elif a in ("acceptPickup","reschedule"):
        check(own and state=="Proposed" and data.get("point")==item["point"],
              "Pickup details changed. Refresh before confirming.")
        item["status"]="Confirmed" if a=="acceptPickup" else "Submitted"
        if a=="reschedule":
            item.pop("point", None)
    elif a=="received":
        check(staff and not own and state=="Confirmed")
        item.pop("point",None)
        item["status"]="Inspection"
    elif a=="retire":
        check(staff and state=="Inspection")
        item.pop("photo",None)
        item["status"]="Not suitable"
    elif a=="release":
        check(staff and not own and state=="Inspection" and data.get("checked") is True)
        check(item["shape"] not in PERSONAL or item["condition"]=="New",
              "Only new personal supports and hearing devices can be released.")
        check(item["shape"] not in PERSONAL or data.get("condition") == "New")
        check(data.get("condition") in ("New","Like new","Good"))
        item.update(owner=sub, donor=item["owner"], charity=True, status="Listed", rate=0, confirmedOn=today.isoformat(),
                    condition=data["condition"], start=today.isoformat(), end=(today+timedelta(days=365)).isoformat(),
                    title=field(data,"title",80), area=field(data,"area",60))
        del item["kind"]
    else:
        raise Rejected("Unavailable action.")
    return item


def check_handoff(bookings, booking, sale, today):
    day = today.isoformat()
    check(booking["start"] <= day and (sale or day <= booking["end"]),
          "Use the agreed handover dates. Cancel expired rentals and request new dates.")
    # Reserved dates may have ended while the physical item is still away.
    check(not any(other["state"] in ("Collected", "Return requested") or
                  (other["state"] == "Approved" and other.get("deliveryStatus") == "Dispatched")
                  for other in bookings),
          "This item is still out. Confirm its return before the next handover.")


def change(item, data, sub, staff, today):
    action = data.get("action")
    if action in ("donate","suggest") or (item and item.get("kind")):
        return contribution(item, data, sub, staff, today)
    if action == "create":
        check(data.get("ownerConfirmed") is True, "Confirm you have permission to offer this real item.")
        check(data.get("shape") not in PERSONAL or data.get("condition")=="New",
              "List personal supports and hearing devices only when new.")
        mode = data.get("mode", "rent")
        check(mode in ("rent", "sale"), "Choose rent or resale.")
        rate = data.get("rate")
        check(type(rate) is int and 0 <= rate <= (100000 if mode == "sale" else 10000), "Enter a valid price.")
        check(data.get("shape") in SHAPES and data.get("condition") in ("New", "Like new", "Good", "Used"))
        return dict(id=str(uuid.uuid4()), owner=sub, status="In review", confirmedOn=today.isoformat(),
                    title=field(data, "title", 80), city=field(data, "city", 60),
                    area=field(data, "area", 60), shape=data["shape"], condition=data["condition"],
                    rate=rate, mode=mode, bookings=[], **picture(data), **period(data, today, 366))
    check(item is not None)
    own = item["owner"] == sub
    bookings = item["bookings"]
    sale = item.get("mode") == "sale"
    personal = item["shape"] in PERSONAL
    exclusive = sale or personal
    if personal and action in ("publish", "resume", "request", "approve", "collect", "dispatch"):
        check(item["condition"] == "New" and not any(b["state"] in ("Returned", "Completed", "Collected", "Return requested") for b in bookings),
              "Personal supports must be new and cannot be lent again.")
    if action in ("publish", "reject"):
        check(staff and not own and item["status"] == "In review")
        if action == "publish":
            check(item.get("confirmedOn") and item["end"] >= today.isoformat(),
                  "An unconfirmed or expired listing cannot be published.")
        item["status"] = "Listed" if action == "publish" else "Rejected"
    elif action == "reconfirm":
        check(own and item["status"] in ("In review", "Listed", "Paused")
              and item["end"] >= today.isoformat() and data.get("ownerConfirmed") is True)
        item["confirmedOn"] = today.isoformat()
    elif action in ("pause", "resume"):
        check(own and item["status"] == ("Listed" if action == "pause" else "Paused"))
        if action == "resume":
            check(item.get("confirmedOn") and item["end"] >= today.isoformat(),
                  "Confirm a real item with valid dates before resuming.")
        item["status"] = "Paused" if action == "pause" else "Listed"
    elif action == "request":
        check(not own and item["status"] == "Listed")
        dates = period(data, today, 1 if sale else 30)
        check(item["start"] <= dates["start"] and dates["end"] <= item["end"],
              "Choose dates within the listing window.")
        check(len(bookings) < 200, "This listing has reached its booking limit.")
        check(not any(b["borrower"] == sub and b["state"] in ACTIVE for b in bookings),
              "You already have an active request for this item.")
        check(not any(b["state"] in BLOCKING and (exclusive or overlap(b, dates)) for b in bookings),
              "Those dates are already booked.")
        check(sum(b["borrower"] == sub and b.get("requestedOn") == today.isoformat() for b in bookings) < 5,
              "Five requests for this item today. Try again tomorrow (IST).")
        preference = data.get("preference", "pickup")
        check(preference in ("pickup", "delivery"))
        bookings.append(dict(id=str(uuid.uuid4()), borrower=sub, state="Pending", requestedOn=today.isoformat(), preference=preference, **dates))
    else:
        b = next((b for b in bookings if b["id"] == data.get("booking")), None)
        check(b is not None)
        borrower = b["borrower"] == sub
        state = b["state"]
        if action == "approve":
            check(own and state == "Pending" and item["status"] == "Listed")
            check(b["start"] >= today.isoformat(), "The requested start date has passed.")
            check(not any(x["state"] in BLOCKING and (exclusive or overlap(x, b)) for x in bookings),
                  "Those dates are already booked.")
            mode = data.get("handoff", "pickup")
            check(mode in ("pickup", "delivery"))
            b.update(state="Approved", pickup=field(data, "pickup", 160), handoff=mode)
            if mode == "delivery":
                courier = data.get("courier", "owner")
                check(courier in ("owner", "porter", "uber", "other"))
                b["courier"] = courier
                b["deliveryStatus"] = "Preparing"
            for other in bookings:
                if other["state"] == "Pending" and (exclusive or overlap(other, b)):
                    other["state"] = "Declined"
        elif action == "decline":
            check(own and state == "Pending")
            b["state"] = "Declined"
        elif action == "cancel":
            check((borrower and state in ("Pending", "Approved")) or (own and state == "Approved"))
            check(b.get("deliveryStatus") != "Dispatched", "Delivery is already dispatched; coordinate receipt and return.")
            b["state"] = "Cancelled"
        elif action == "dispatch":
            check(own and state == "Approved" and b.get("handoff") == "delivery" and b.get("deliveryStatus") == "Preparing")
            check_handoff(bookings, b, sale, today)
            if not sale:
                check(data.get("readyForUse") is True, "Confirm equipment readiness before handover.")
                b["checkedOn"] = today.isoformat()
            b["deliveryStatus"] = "Dispatched"
            b["dispatchedAt"] = datetime.now(timezone.utc).isoformat()
        elif action == "recover":
            check(own and not sale and state == "Approved" and b.get("handoff") == "delivery"
                  and b.get("deliveryStatus") == "Dispatched" and data.get("physicallyReturned") is True,
                  "Only the owner can confirm physical return of a dispatched rental.")
            b.update(state="Returned", recoveredAt=datetime.now(timezone.utc).isoformat())
            b.pop("deliveryStatus", None)
        elif action == "delivered":
            check(borrower and state == "Approved" and b.get("deliveryStatus") == "Dispatched")
            check(not any(x["state"] in ("Collected", "Return requested") for x in bookings))
            b.update(state="Completed" if sale else "Collected", deliveryStatus="Received", receivedAt=datetime.now(timezone.utc).isoformat())
            if sale: item["status"] = "Sold"
        elif action == "collect":
            check(b.get("handoff", "pickup") == "pickup")
            check(own and state == "Approved")
            check_handoff(bookings, b, sale, today)
            if not sale:
                check(data.get("readyForUse") is True, "Confirm equipment readiness before handover.")
                b["checkedOn"] = today.isoformat()
            b["state"] = "Completed" if sale else "Collected"
            if sale: item["status"] = "Sold"
        elif action == "return":
            check(not sale and borrower and state == "Collected")
            b["state"] = "Return requested"
        elif action == "confirm":
            check(not sale and own and state in ("Collected", "Return requested"))
            b["state"] = "Returned"
        else:
            raise Rejected("Unknown action.")
        if personal and b["state"] == "Returned":
            item["status"] = "Paused"
        if b["state"] not in ACTIVE:
            b.pop("pickup", None)
    return item


def visible(item, sub, staff, offers=False):
    if offers:
        if item.get("donor")==sub:
            return dict(id=item["id"],mine=True,title=item["title"],shape=item["shape"],kind="donate",status="Released free")
        if not item.get("kind") or not (staff or item["owner"]==sub or item["status"]=="Published"):
            return None
        return dict({k:v for k,v in item.items() if k not in ("owner","version","bookings")},mine=item["owner"]==sub)
    if item.get("kind"):
        return None
    own = item["owner"] == sub
    requests = [{k: v for k, v in b.items() if k not in ("borrower", "requestedOn")}
                for b in item["bookings"] if own or b["borrower"] == sub]
    if not (own or requests or item["status"] == "Listed" or
            (staff and item["status"] == "In review")):
        return None
    result = {k: v for k, v in item.items() if k not in ("owner", "version", "bookings", "donor")}
    result.update(mine=own, bookings=requests,
                  reserved=[dict(start=b["start"], end=b["end"]) for b in item["bookings"]
                            if b["state"] in BLOCKING])
    return result


TRACK_ACTIONS = ("trackingRead", "trackingStart", "trackingUpdate", "trackingStop")


def tracking(inventory, store, data, sub, now):
    """Approximate owner location, restricted to one dispatched delivery.
    Store only the latest point in the existing TTL table. No route history.
    """
    action = data.get("action")
    check(action in TRACK_ACTIONS)
    try:
        listing, booking = (str(uuid.UUID(data[k])) for k in ("id", "booking"))
    except (ValueError, TypeError, KeyError, AttributeError):
        raise Rejected("Delivery tracking is unavailable.")
    item = inventory.get_item(Key={"id": listing}, ConsistentRead=True).get("Item")
    b = next((b for b in (item or {}).get("bookings", []) if b["id"] == booking), None)
    check(item and b and sub in (item["owner"], b["borrower"]), "Delivery tracking is unavailable.")
    own = item["owner"] == sub
    active = b["state"] == "Approved" and b.get("handoff") == "delivery" and b.get("deliveryStatus") == "Dispatched" and b.get("courier", "owner") == "owner"
    key = "delivery:" + listing + ":" + booking
    if action == "trackingRead" and not active:
        return {"point": None}
    if action != "trackingRead":
        check(own, "Only the delivery owner can share or stop location.")
    old = store.get_item(Key={"id": key}, ConsistentRead=True).get("Item")
    if action == "trackingRead":
        if not old or old.get("expires", 0) <= now or old.get("revoked"):
            return {"point": None}
        return {"point": {k: old[k] for k in ("latE3", "lonE3", "updated", "expires")}}
    try:
        session = str(uuid.UUID(data["session"]))
    except (ValueError, TypeError, KeyError, AttributeError):
        raise Rejected("Invalid tracking session.")
    if action == "trackingStop":
        if not old or old.get("session") != session:
            return {"stopped": True}
        # Tombstone prevents a late update from reopening the stopped session.
        row = dict(id=key, session=session, revoked=True, expires=now+120)
    else:
        check(active and data.get("consent") is True, "Share location only during an active delivery.")
        lat, lon = data.get("latE3"), data.get("lonE3")
        check(type(lat) is int and type(lon) is int and -90000 <= lat <= 90000 and -180000 <= lon <= 180000,
              "Invalid approximate location.")
        if action == "trackingUpdate":
            check(old and old.get("session")==session and not old.get("revoked") and old.get("expires",0)>now,
                  "Location sharing expired. Start again.")
            check(now-old["updated"] >= 25,"Wait before updating the location.")
        else:
            check(not old or old.get("expires",0)<=now or old.get("session") != session,
                  "Start a new sharing session.")
            check(not old or old.get("revoked") or now-old.get("updated",0)>=25,
                  "Location is already being shared. Wait before starting again.")
        row = dict(id=key, session=session, latE3=lat, lonE3=lon, updated=now, expires=now+120)
    row["revision"] = str(uuid.uuid4())
    condition = (dict(ConditionExpression="#v = :old", ExpressionAttributeNames={"#v":"revision"},
                      ExpressionAttributeValues={":old":old["revision"]}) if old else
                 dict(ConditionExpression="attribute_not_exists(id)"))
    store.put_item(Item=row, **condition)
    return {"stopped": True} if action == "trackingStop" else {"point": {k: row[k] for k in ("latE3","lonE3","updated","expires")}}


def transact(table, data, sub, staff, today, verified=lambda owner: False, organization=lambda owner: None):
    action = data.get("action")
    if action == "eligibility":
        return {"eligible": verified(sub)}
    if action in ("create", "resume", "release"):
        check(verified(sub), "Verify your identity, PwD credential or organization before listing equipment.")
    if data.get("action") in ("list","offers"):
        params = dict(Limit=25, ConsistentRead=True)
        if data.get("cursor"):
            params["ExclusiveStartKey"] = dict(id=str(uuid.UUID(str(data["cursor"]))))
        activity = data["action"] == "list" and data.get("activity") is True
        if activity:
            fields = ("id", "owner", "status", "bookings", "title", "kind", "donor", "version")
            names = {"#"+name: name for name in fields}
            params.update(ProjectionExpression=", ".join(names), ExpressionAttributeNames=names)
        page = table.scan(**params)
        if activity:
            updates, rentals = [], []
            for item in page["Items"]:
                own = item["owner"] == sub
                if item.get("donor") == sub:
                    updates.append(dict(id=item["id"], title=item["title"], mine=True,
                                        status="Released free", revision=0))
                if item.get("kind") == "donate" and (own or staff):
                    updates.append(dict(id=item["id"], title=item["title"], mine=own,
                                        status=item["status"], revision=int(item["version"])))
                if item.get("kind"):
                    continue
                bookings = [{k: b[k] for k in ("id","state","start","end")}
                            for b in item["bookings"] if own or b["borrower"] == sub]
                if own or bookings:
                    rentals.append(dict(id=item["id"], title=item["title"], mine=own,
                                        status=item["status"], bookings=bookings))
            return dict(items=rentals, donations=updates,
                        cursor=page.get("LastEvaluatedKey", {}).get("id"))
        return dict(items=list(filter(None, (visible(i, sub, staff, data["action"]=="offers") for i in page["Items"]))),
                    cursor=page.get("LastEvaluatedKey", {}).get("id"))
    before = None
    if data.get("action") not in ("create","donate","suggest"):
        key = data.get("id")
        check(isinstance(key, str) and len(key) == 36)
        before = table.get_item(Key={"id": key}, ConsistentRead=True).get("Item")
    if action == "publish":
        check(before and verified(before["owner"]), "The listing owner needs an active verification.")
    item = change(before, data, sub, staff, today)
    if action == "create":
        org = organization(sub)
        if org:
            item["organizationName"] = org
    version = item.get("version", 0)
    item["version"] = version + 1
    params = dict(ConditionExpression="attribute_not_exists(id)")
    if before:
        params = dict(ConditionExpression="#v = :old", ExpressionAttributeNames={"#v": "version"},
                      ExpressionAttributeValues={":old": version})
    table.put_item(Item=item, **params)
    return dict(item=visible(item, sub, staff, bool(item.get("kind"))))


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
            return reply(403, {"error":"Verify your email before using rentals."})
        staff = False
        if data.get("action") in ("publish", "reject", "list","offers","approveProduct","refuseOffer","propose","received","release","retire"):
            groups = cognito.admin_list_groups_for_user(UserPoolId=os.environ["POOL"], Username=user["Username"])
            staff = any(g["GroupName"] in ("Moderator","Administrator") for g in groups["Groups"])
        table = boto3.resource("dynamodb").Table(os.environ["TABLE"])
        if data.get("action") in TRACK_ACTIONS:
            location_table = boto3.resource("dynamodb").Table(os.environ["VERIFICATION_TABLE"])
            return reply(200, tracking(table, location_table, data, claims["sub"], int(datetime.now(timezone.utc).timestamp())))
        def verified(owner):
            import hashlib
            key = hashlib.sha256(owner.encode()).hexdigest()
            resource = boto3.resource("dynamodb")
            proof_table = resource.Table(os.environ["VERIFICATION_TABLE"])
            current = int(datetime.now(timezone.utc).timestamp())
            for source in ("identity", "locker"):
                proof = proof_table.get_item(Key={"id": source + ":" + key}, ConsistentRead=True).get("Item", {})
                if proof.get("state") == "approved" and proof.get("expires", 0) > current:
                    return True
            org = resource.Table(os.environ["ORGANIZATION_TABLE"]).get_item(Key={"id": key}, ConsistentRead=True).get("Item", {})
            return org.get("status") == "Approved"
        def organization(owner):
            import hashlib
            key = hashlib.sha256(owner.encode()).hexdigest()
            org = boto3.resource("dynamodb").Table(os.environ["ORGANIZATION_TABLE"]).get_item(Key={"id": key}, ConsistentRead=True).get("Item", {})
            return org.get("name") if org.get("status") == "Approved" else None
        return reply(200, transact(table, data, claims["sub"], staff, datetime.now(IST).date(), verified, organization))
    except Rejected as error:
        return reply(400, {"error":str(error)})
    except (TypeError, ValueError):
        return reply(400, {"error":"Check your entries."})
    except ClientError as error:
        code = error.response["Error"]["Code"]
        if code == "ConditionalCheckFailedException":
            return reply(409, {"error":"This item has changed. Refresh before retrying."})
        if code == "NotAuthorizedException":
            return reply(401, {"error":"Sign in again."})
        return reply(503, {"error":"Service unavailable. Refresh to check the latest status."})

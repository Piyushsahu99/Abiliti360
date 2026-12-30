import unittest
from copy import deepcopy
from datetime import date
from rentals import transact, tracking, Rejected


class Table:
    def __init__(self):
        self.item = None

    def scan(self, **kwargs):
        return {"Items": [deepcopy(self.item)] if self.item else []}

    def get_item(self, **kwargs):
        return {"Item": deepcopy(self.item)}

    def put_item(self, Item, **kwargs):
        if self.item:
            assert kwargs["ExpressionAttributeValues"][":old"] == self.item["version"]
            assert kwargs["ConditionExpression"] == "#v = :old"
        else:
            assert kwargs["ConditionExpression"] == "attribute_not_exists(id)"
        self.item = deepcopy(Item)


class LocationTable:
    def __init__(self): self.rows = {}
    def get_item(self, Key, **kwargs):
        return {"Item": deepcopy(self.rows.get(Key["id"]))}
    def put_item(self, Item, **kwargs):
        old = self.rows.get(Item["id"])
        if old:
            assert kwargs["ExpressionAttributeValues"][":old"] == old["revision"]
        else:
            assert kwargs["ConditionExpression"] == "attribute_not_exists(id)"
        self.rows[Item["id"]] = deepcopy(Item)

class TestRentals(unittest.TestCase):
    def call(self, actor, action, **data):
        if action in ("collect", "dispatch"):
            data.setdefault("readyForUse", True)
        return transact(self.table, dict(action=action,id=self.id,**data),actor,
                        actor=="staff",date(2026,12,14),lambda owner: owner in ("owner","staff","family","seller"))

    def setUp(self):
        self.table = Table()
        self.id = ""
        self.id = self.call("owner","create",ownerConfirmed=True,shape="chair",city="Kanpur",area="Civil Lines",
                            condition="Good",title="Wheelchair",rate=25,start="2026-12-14",
                            end="2027-01-15")["item"]["id"]

    def pair(self, handoff):
        self.call("staff", "publish")
        ids = []
        for actor, day, mode in [("first", "2026-12-14", "delivery"), ("second", "2026-12-15", handoff)]:
            self.call(actor, "request", start=day, end=day)
            ids.append(self.table.item["bookings"][-1]["id"])
            self.call("owner", "approve", booking=ids[-1], pickup="Library gate", handoff=mode)
        return ids

    def handoff(self, action, booking, day=15):
        return transact(self.table, dict(action=action, id=self.id, booking=booking, readyForUse=True),
                        "owner", False, date(2026, 12, day))

    def test_dispatch_dates_and_retries(self):
        first, second = self.pair("delivery")
        self.assertRaises(Rejected, self.handoff, "dispatch", second, 14)
        self.assertRaises(Rejected, self.handoff, "dispatch", first, 15)
        self.handoff("dispatch", second)
        saved = deepcopy(self.table.item)
        self.assertRaises(Rejected, self.handoff, "dispatch", second)
        self.assertEqual(saved, self.table.item)

    def check_turnaround(self, mode, action):
        first, second = self.pair(mode)
        self.handoff("dispatch", first, 14)
        for step in (None, "delivered", "return"):
            if step:
                transact(self.table, dict(action=step, id=self.id, booking=first),
                         "first", False, date(2026, 12, 15))
            before = deepcopy(self.table.item)
            with self.assertRaisesRegex(Rejected, "still out"):
                self.handoff(action, second)
            self.assertEqual(before, self.table.item)
        self.handoff("confirm", first)
        self.handoff(action, second)
        current = self.table.item["bookings"][1]
        self.assertEqual(current.get("deliveryStatus", current["state"]),
                         "Dispatched" if mode == "delivery" else "Collected")

    def test_dispatch_waits_for_physical_return(self):
        self.check_turnaround("delivery", "dispatch")

    def test_pickup_waits_for_physical_return(self):
        self.check_turnaround("pickup", "collect")

    def test_dispatch_recovery_requires_owner_and_physical_return(self):
        first, second = self.pair("delivery")
        self.handoff("dispatch", first, 14)
        def recover(user, confirmed, booking=first):
            return transact(self.table, dict(action="recover", id=self.id, booking=booking,
                            physicallyReturned=confirmed), user, user=="staff", date(2026,12,15))
        for user, confirmed in [("first", True), ("staff", True), ("owner", False), ("owner", "true")]:
            self.assertRaises(Rejected, recover, user, confirmed)
        self.assertRaises(Rejected, recover, "owner", True, second)
        recover("owner", True)
        closed = self.table.item["bookings"][0]
        self.assertEqual(closed["state"], "Returned")
        self.assertIn("recoveredAt", closed)
        self.assertNotIn("pickup", closed)
        self.assertNotIn("deliveryStatus", closed)
        self.assertRaises(Rejected, recover, "owner", True)
        self.assertRaises(Rejected, self.call, "first", "delivered", booking=first)
        self.handoff("dispatch", second)

    def test_verification_and_delivery(self):
        self.assertFalse(transact(self.table, {"action":"eligibility"}, "unverified", False, date(2026,12,14))["eligible"])
        self.assertRaises(Rejected, transact, self.table, {"action":"create"}, "unverified", False, date(2026,12,14))
        self.call("staff","publish")
        self.call("borrower","request",start="2026-12-14",end="2026-12-15")
        booking=self.table.item["bookings"][0]["id"]
        self.call("owner","approve",booking=booking,pickup="Public library",handoff="delivery")
        self.assertRaises(Rejected,self.call,"borrower","dispatch",booking=booking)
        self.call("owner","dispatch",booking=booking)
        self.assertRaises(Rejected,self.call,"owner","delivered",booking=booking)
        self.assertRaises(Rejected,self.call,"other","delivered",booking=booking)
        self.call("borrower","delivered",booking=booking)
        self.assertEqual(self.table.item["bookings"][0]["deliveryStatus"],"Received")

    def test_resale_handoff_no_double_sale(self):
        self.table = Table()
        self.id = self.call("owner", "create", ownerConfirmed=True, shape="chair", city="Kanpur",
                            area="Civil Lines", condition="Good", title="Wheelchair", rate=1500,
                            mode="sale", start="2026-12-14", end="2027-01-15")["item"]["id"]
        self.call("staff", "publish")
        self.assertRaises(Rejected, self.call, "borrower", "request", start="2026-12-14", end="2026-12-15")
        self.call("borrower", "request", start="2026-12-14", end="2026-12-14", preference="delivery")
        self.call("other", "request", start="2026-12-15", end="2026-12-15")
        booking = self.table.item["bookings"][0]["id"]
        self.call("owner", "approve", booking=booking, pickup="Public library", handoff="delivery", courier="porter")
        self.assertEqual(self.table.item["bookings"][1]["state"], "Declined")
        self.assertRaises(Rejected, self.call, "other", "request", start="2026-12-16", end="2026-12-16")
        self.call("owner", "dispatch", booking=booking)
        self.assertRaises(Rejected, tracking, self.table, LocationTable(),
                          dict(id=self.id, booking=booking, action="trackingStart", consent=True,
                               latE3=26450, lonE3=80330), "owner", 1000)
        self.call("borrower", "delivered", booking=booking)
        self.assertEqual(self.table.item["status"], "Sold")
        self.assertEqual(self.table.item["bookings"][0]["state"], "Completed")
        self.assertRaises(Rejected, self.call, "borrower", "return", booking=booking)
        self.assertRaises(Rejected, self.call, "owner", "resume")
        self.assertEqual(self.call("guest", "list")["items"], [])

    def test_sale_late_pickup_and_rental_date_guard(self):
        self.table = Table()
        self.id = self.call("owner", "create", ownerConfirmed=True, shape="chair", city="Kanpur",
                            area="Civil Lines", condition="Good", title="Wheelchair", rate=1500,
                            mode="sale", start="2026-12-14", end="2026-12-16")["item"]["id"]
        self.call("staff", "publish")
        self.call("borrower", "request", start="2026-12-15", end="2026-12-15")
        booking = self.table.item["bookings"][0]["id"]
        self.call("owner", "approve", booking=booking, pickup="Public library", handoff="pickup")
        self.assertRaises(Rejected, self.call, "owner", "collect", booking=booking)
        data = dict(action="collect", id=self.id, booking=booking)
        self.assertRaises(Rejected, transact, self.table, data, "borrower", False, date(2026,12,17))
        transact(self.table, data, "owner", False, date(2026,12,17))
        self.assertEqual(self.table.item["status"], "Sold")
        self.assertEqual(self.table.item["bookings"][0]["state"], "Completed")
        self.assertRaises(Rejected, transact, self.table, data, "owner", False, date(2026,12,18))

        self.setUp()
        self.call("staff", "publish")
        self.call("borrower", "request", start="2026-12-14", end="2026-12-14")
        booking = self.table.item["bookings"][0]["id"]
        self.call("owner", "approve", booking=booking, pickup="Public library", handoff="pickup")
        self.assertRaises(Rejected, transact, self.table,
                          dict(action="collect", id=self.id, booking=booking),
                          "owner", False, date(2026,12,15))

    def test_org_name_from_server_not_request(self):
        self.table = Table()
        data = dict(action="create", ownerConfirmed=True, shape="chair", city="Kanpur", area="Civil Lines",
                    title="Wheelchair", condition="Good", rate=0, start="2026-12-14", end="2027-01-15",
                    organizationName="Forged name")
        item = transact(self.table, data, "owner", False, date(2026,12,14), lambda _: True,
                        lambda _: "Reviewed organization")["item"]
        self.assertEqual(item["organizationName"], "Reviewed organization")

    def test_delivery_location_privacy_and_expiry(self):
        import uuid
        self.call("staff","publish")
        self.call("borrower","request",start="2026-12-14",end="2026-12-15")
        booking=self.table.item["bookings"][0]["id"]
        self.call("owner","approve",booking=booking,pickup="Public library",handoff="delivery")
        store=LocationTable()
        session=str(uuid.uuid4())
        def call(actor,action,time=1000,**data):
            return tracking(self.table,store,dict(id=self.id,booking=booking,action=action,session=session,**data),actor,time)
        coordinates=dict(consent=True,latE3=26450,lonE3=80330)
        self.assertRaises(Rejected,call,"owner","trackingStart",**coordinates)
        self.call("owner","dispatch",booking=booking)
        self.assertRaises(Rejected,call,"borrower","trackingStart",**coordinates)
        self.assertRaises(Rejected,call,"other","trackingRead")
        self.assertRaises(Rejected,call,"staff","trackingRead")
        self.assertRaises(Rejected,call,"owner","trackingStart",consent=False,latE3=26450,lonE3=80330)
        self.assertRaises(Rejected,call,"owner","trackingStart",consent=True,latE3=90001,lonE3=0)
        p=call("owner","trackingStart",**coordinates)["point"]
        self.assertEqual(p, {"latE3":26450,"lonE3":80330,"updated":1000,"expires":1120})
        self.assertEqual(call("borrower","trackingRead")["point"],p)
        self.assertRaises(Rejected,call,"borrower","trackingStop")
        self.assertRaises(Rejected,call,"owner","trackingUpdate",1010,**coordinates)
        self.assertEqual(call("owner","trackingUpdate",1030,**coordinates)["point"]["expires"],1150)
        self.assertIsNone(call("borrower","trackingRead",1150)["point"])
        call("owner","trackingStop",1040)
        self.assertIsNone(call("borrower","trackingRead",1041)["point"])
        self.assertRaises(Rejected,call,"owner","trackingUpdate",1070,**coordinates)
        self.assertRaises(Rejected,call,"owner","trackingStart",1070,**coordinates)
        session=str(uuid.uuid4())
        call("owner","trackingStart",1071,**coordinates)
        self.call("borrower","delivered",booking=booking)
        self.assertIsNone(call("borrower","trackingRead",1072)["point"])
        self.assertRaises(Rejected,call,"owner","trackingUpdate",1101,**coordinates)
        self.assertNotIn("latE3", str(self.call("borrower","list")))

    def test_ortho_kit(self):
        for shape in ("scooter", "rollator", "bed"):
            self.table = Table()
            self.call("owner","create",ownerConfirmed=True,shape=shape,city="Kanpur",area="Park",
                      condition="Good",title="Recovery equipment",rate=40,start="2026-12-14",end="2026-12-20")
            self.assertEqual(self.table.item["shape"],shape)

    def test_new_personal_support_is_single_recipient(self):
        self.table = Table()
        details = dict(ownerConfirmed=True,shape="knee",city="Kanpur",area="Park",
                       title="Knee brace",rate=40,start="2026-12-14",end="2026-12-20")
        self.assertRaises(Rejected,self.call,"owner","create",condition="Used",**details)
        self.id = self.call("owner","create",condition="New",**details)["item"]["id"]
        self.call("staff","publish")
        for user, day in [("first","2026-12-14"),("second","2026-12-15")]:
            self.call(user,"request",start=day,end=day)
        first = self.table.item["bookings"][0]["id"]
        self.call("owner","approve",booking=first,pickup="Library gate",handoff="delivery")
        self.assertEqual(self.table.item["bookings"][1]["state"],"Declined")
        self.assertRaises(Rejected,self.call,"owner","dispatch",booking=first,readyForUse=False)
        self.call("owner","dispatch",booking=first)
        self.call("first","delivered",booking=first)
        self.call("owner","confirm",booking=first)
        self.assertEqual(self.table.item["status"],"Paused")
        self.assertRaises(Rejected,self.call,"owner","resume")

    def test_spam_limit_is_per_item_member_and_ist_day(self):
        self.call("staff","publish")
        dates = dict(start="2026-12-16",end="2026-12-17")
        for _ in range(5):
            b=self.call("a","request",**dates)["item"]["bookings"][-1]
            self.assertNotIn("requestedOn", b)
            self.call("a","cancel",booking=b["id"])
        with self.assertRaisesRegex(Rejected,"Five requests"):
            self.call("a","request",**dates)
        self.call("b","request",**dates)
        transact(self.table,dict(action="request",id=self.id,**dates),"a",False,date(2026,12,15))

    def test_owner_confirmation(self):
        self.assertRaises(Rejected,self.call,"owner","create",shape="chair",city="Kanpur",
                          area="Park",condition="Good",title="Chair",rate=0,
                          start="2026-12-14",end="2026-12-18")
        self.assertRaises(Rejected,transact,self.table,dict(action="publish",id=self.id),
                          "owner",True,date(2026,12,14))
        del self.table.item["confirmedOn"]
        self.assertRaises(Rejected,self.call,"staff","publish")
        self.assertRaises(Rejected,self.call,"staff","reconfirm",ownerConfirmed=True)
        self.call("owner","reconfirm",ownerConfirmed=True)
        self.call("staff","publish")
        self.assertEqual(self.table.item["confirmedOn"],"2026-12-14")
        self.call("owner","pause")
        self.assertRaises(Rejected,transact,self.table,dict(action="resume",id=self.id),
                          "owner",False,date(2027,1,16))

    def test_extended_categories(self):
        for shape in "magnifier display board switch keyboard alert rail seat cushion clock loop cutlery".split():
            self.table = Table()
            self.id = ""
            self.call("owner", "donate", shape=shape, consent=True, title="Equipment",
                      condition="New", city="Kanpur", area="Civil Lines")
            self.assertEqual(self.table.item["shape"],shape)
            self.assertEqual(self.table.item["status"],"Submitted")

    def test_access(self):
        self.assertEqual(self.call("guest","list")["items"],[])
        self.assertEqual(len(self.call("staff","list")["items"]),1)
        self.assertRaises(Rejected,self.call,"owner","publish")
        self.call("staff","publish")
        self.assertRaises(Rejected,self.call,"other","pause")
        self.call("owner","pause")
        self.assertEqual(self.call("guest","list")["items"],[])
        self.call("owner","resume")
        for actor,start,end in [("owner","2026-12-14","2026-12-15"),
                                ("user","2026-12-13","2026-12-15"),
                                ("user","2026-12-14","2027-01-16"),
                                ("user","2026-12-18","2026-12-16")]:
            self.assertRaises(Rejected,self.call,actor,"request",start=start,end=end)

    def test_booking(self):
        self.call("staff","publish")
        def request(actor,day):
            return self.call(actor,"request",start="2026-12-"+day,end="2026-12-16")["item"]["bookings"][-1]["id"]
        first = request("A","14")
        second = request("B","16")
        approval = dict(booking=first,pickup="Station gate at noon")
        self.assertRaises(Rejected,self.call,"A","approve",**approval)
        self.call("owner","approve",**approval)
        self.assertRaises(Rejected,self.call,"owner","approve",booking=second,pickup="Station")
        other = self.call("B","list")["items"][0]
        self.assertEqual(other["bookings"][0]["state"],"Declined")
        self.assertNotIn("Station",str(other))
        self.assertNotIn("owner",other)
        self.assertNotIn("borrower",other["bookings"][0])
        self.assertRaises(Rejected,request,"C","15")
        self.assertRaises(Rejected,self.call,"B","cancel",booking=first)
        self.assertRaises(Rejected,self.call,"owner","collect",booking=first,readyForUse="yes")
        self.call("owner","collect",booking=first)
        self.assertEqual(self.table.item["bookings"][0]["checkedOn"],"2026-12-14")
        self.assertRaises(Rejected,self.call,"A","cancel",booking=first)
        self.call("A","return",booking=first)
        self.assertRaises(Rejected,self.call,"A","confirm",booking=first)
        done=self.call("owner","confirm",booking=first)["item"]
        self.assertEqual(done["reserved"],[])
        self.assertNotIn("Station",str(done))
        new=request("B","14")
        self.call("B","cancel",booking=new)
        self.assertEqual(self.table.item["bookings"][-1]["state"],"Cancelled")


    def test_donation(self):
        self.table=Table()
        self.id=self.call("family","donate",title="Chair",city="Kanpur",area="Park",condition="Good",shape="chair",consent=True)["item"]["id"]
        self.assertFalse(self.call("other","offers")["items"])
        self.assertRaises(Rejected,self.call,"other","propose",point="X")
        self.call("staff","propose",point="Library gate at noon")
        for who in ("staff","family","other"):
            activity = self.call(who,"list",activity=True)
            self.assertEqual(len(activity["donations"]),int(who!="other"))
            self.assertNotIn("Library gate",str(activity))
            self.assertNotIn("Park",str(activity))
        self.assertRaises(Rejected,self.call,"family","acceptPickup",point="old")
        self.assertRaises(Rejected,self.call,"staff","received")
        self.call("family","acceptPickup",point="Library gate at noon")
        self.call("staff","received")
        self.assertRaises(Rejected,self.call,"family","release",checked=True)
        self.assertRaises(Rejected,self.call,"staff","release",checked=False)
        self.call("staff","release",checked=True,title="Chair",condition="Good",area="Centre",rate=500)
        self.assertEqual(self.call("family","list",activity=True)["donations"][0]["status"],"Released free")
        self.assertFalse(self.call("other","list",activity=True)["donations"])
        public=self.call("other","list")["items"][0]
        self.assertEqual(public["rate"],0)
        for key in ["Library gate","family","Park","donor"]:
            self.assertNotIn(key,str(public))

    def test_product(self):
        self.table=Table()
        details=dict(title="Vision",brand="Example",consent=True,shape="glasses")
        self.assertRaises(Rejected,self.call,"seller","suggest",url="javascript:alert(1)",**details)
        self.assertRaises(Rejected,self.call,"seller","suggest",url="https://example.org/",photo="data:image/svg+xml,test",**details)
        self.id=self.call("seller","suggest",url="https://example.org/p",**details)["item"]["id"]
        self.assertFalse(self.call("other","offers")["items"])
        self.assertRaises(Rejected,self.call,"seller","approveProduct",checked=True)
        self.assertRaises(Rejected,self.call,"staff","approveProduct",checked=True,affiliate="https://other.org/p")
        self.call("staff","approveProduct",checked=True,affiliate="https://example.org/p?ref=test")
        self.assertTrue(self.call("other","offers")["items"])
        self.call("seller","withdrawOffer")
        self.assertFalse(self.call("other","offers")["items"])

if __name__ == "__main__":
    unittest.main()

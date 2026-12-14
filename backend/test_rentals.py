import unittest
from copy import deepcopy
from datetime import date
from rentals import transact, Rejected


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


class TestRentals(unittest.TestCase):
    def call(self, actor, action, **data):
        return transact(self.table, dict(action=action,id=self.id,**data),actor,
                        actor=="staff",date(2026,12,14))

    def setUp(self):
        self.table = Table()
        self.id = ""
        self.id = self.call("owner","create",shape="chair",city="Kanpur",area="Civil Lines",
                            condition="Good",title="Wheelchair",rate=25,start="2026-12-14",
                            end="2027-01-15")["item"]["id"]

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
        self.call("owner","collect",booking=first)
        self.assertRaises(Rejected,self.call,"A","cancel",booking=first)
        self.call("A","return",booking=first)
        self.assertRaises(Rejected,self.call,"A","confirm",booking=first)
        done=self.call("owner","confirm",booking=first)["item"]
        self.assertEqual(done["reserved"],[])
        self.assertNotIn("Station",str(done))
        new=request("B","14")
        self.call("B","cancel",booking=new)
        self.assertEqual(self.table.item["bookings"][-1]["state"],"Cancelled")


if __name__ == "__main__":
    unittest.main()

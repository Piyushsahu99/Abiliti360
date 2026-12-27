from copy import deepcopy
from datetime import datetime
import unittest
from network import transact, Rejected, IST

class Table:
    def __init__(self):
        self.rows = {}

    def get_item(self, Key, **kwargs):
        return {"Item":deepcopy(self.rows.get(Key["id"]))}

    def put_item(self, Item, **kwargs):
        old = self.rows.get(Item["id"])
        if old:
            assert kwargs["ExpressionAttributeValues"][":v"] == old["version"]
            assert kwargs["ConditionExpression"] == "#v = :v"
        else:
            assert kwargs["ConditionExpression"] == "attribute_not_exists(id)"
        self.rows[Item["id"]] = deepcopy(Item)

    def scan(self, **kwargs):
        return dict(Items=list(self.rows.values()))

class Network(unittest.TestCase):
    def call(self, user, action="list", **kw):
        return transact(self.table,dict(action=action,**kw),user,user=="staff",datetime.now(IST))

    def setUp(self):
        self.table=Table()
        for name, city in [("helper","Kanpur"),("other","Unnao"),("second","kanpur")]:
            self.call(name,"register",alias="Friend",city=city,topic="Education",slot="Morning")
            p=self.call(name)["profiles"][-1]
            self.assertRaises(Rejected,self.call,name,"approve",id=p["id"],revision=p["revision"])
            self.call("staff","approve",id=p["id"],revision=p["revision"])
        self.call("member","request",city="Kanpur",topic="Education",slot="Flexible",day=datetime.now(IST).date().isoformat())
        self.id=self.call("member")["requests"][0]["id"]

    def test_private(self):
        self.assertFalse(self.call("other")["requests"])
        self.assertRaises(Rejected,self.call,"other","accept",id=self.id)
        self.call("helper","accept",id=self.id)
        self.assertRaises(Rejected,self.call,"second","accept",id=self.id)
        self.call("member","message",id=self.id,body="Library at noon")
        self.assertIn("Library",str(self.call("helper")))
        self.assertNotIn("Library",str(self.call("staff")))
        self.assertRaises(Rejected,self.call,"second","message",id=self.id,body="Hello")
        self.assertRaises(Rejected,self.call,"helper","message",id=self.id,body="9999999999")
        self.call("helper","cancel",id=self.id)
        self.assertNotIn("Library",str(self.table.rows))

    def test_specialist_matching(self):
        for helper, topic in [("scribe", "Exam scribe"), ("companion", "Travel companion")]:
            self.call(helper,"register",alias="Specialist",city="Kanpur",topic=topic,slot="Flexible")
            p = next(p for p in self.call(helper)["profiles"] if p["mine"])
            self.call("staff","approve",id=p["id"],revision=p["revision"])
            self.call("member","request",city="Kanpur",topic=topic,slot="Morning",day=datetime.now(IST).date().isoformat())
        for helper, topic in [("scribe", "Exam scribe"), ("companion", "Travel companion")]:
            matches = self.call(helper)["requests"]
            self.assertEqual([r["topic"] for r in matches], [topic])
            other = next(r for r in self.call("member")["requests"] if r["topic"] != topic and r["topic"] != "Education")
            self.assertRaises(Rejected,self.call,helper,"accept",id=other["id"])
            self.call(helper,"accept",id=matches[0]["id"])
        self.assertEqual([r["topic"] for r in self.call("helper")["requests"]], ["Education"])

    def test_rating(self):
        self.call("helper","accept",id=self.id)
        self.assertRaises(Rejected,self.call,"member","rate",id=self.id,rating=5)
        self.call("helper","finish",id=self.id)
        self.call("member","confirm",id=self.id)
        self.assertRaises(Rejected,self.call,"helper","rate",id=self.id,rating=5)
        self.call("member","rate",id=self.id,rating=4)
        self.assertRaises(Rejected,self.call,"member","rate",id=self.id,rating=5)
        info=self.call("helper")
        self.assertEqual(info["profiles"][0]["average"],4)
        self.call("helper","read",seen=info["now"])
        self.assertFalse(any(x["unread"] for x in self.call("helper")["updates"]))

if __name__=="__main__":
    unittest.main()

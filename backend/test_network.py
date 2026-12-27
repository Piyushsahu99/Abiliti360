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

    def test_plan_reschedule_and_release(self):
        today = datetime.now(IST).date().isoformat()
        self.call("scribe","register",alias="Scribe",city="Kanpur",topic="Exam scribe",slot="Flexible")
        profile = next(p for p in self.call("scribe")["profiles"] if p["mine"])
        self.call("staff","approve",id=profile["id"],revision=profile["revision"])
        base = dict(city="Kanpur",topic="Exam scribe",slot="Morning",day=today)
        self.assertRaises(Rejected,self.call,"student","request",**base,task="Private phone number")
        self.call("student","request",**base,task="Written exam",language="Hindi",duration="2-4 hours")
        request = self.call("scribe")["requests"][0]
        key, revision = request["id"], request["updated"]
        self.assertEqual(request["task"],"Written exam")
        self.assertEqual(request["language"],"Hindi")
        self.assertFalse(self.call("other")["requests"])
        self.assertFalse(self.call("staff")["requests"])
        self.assertRaises(Rejected,self.call,"scribe","reschedule",id=key,revision=revision,day=today,slot="Evening")
        self.assertRaises(Rejected,self.call,"student","reschedule",id=key,revision="stale",day=today,slot="Evening")
        self.call("student","reschedule",id=key,revision=revision,day=today,slot="Evening")
        self.assertRaises(Rejected,self.call,"scribe","accept",id=key,revision=revision)
        latest = self.call("scribe")["requests"][0]
        self.assertEqual(latest["slot"],"Evening")
        self.call("scribe","accept",id=key,revision=latest["updated"])
        self.call("student","message",id=key,body="Meet in the library")
        latest = self.call("student")["requests"][0]
        self.assertRaises(Rejected,self.call,"student","release",id=key,revision=latest["updated"])
        self.assertRaises(Rejected,self.call,"student","reschedule",id=key,revision=latest["updated"],day=today,slot="Morning")
        self.call("scribe","release",id=key,revision=latest["updated"])
        reopened = self.call("student")["requests"][0]
        self.assertEqual(reopened["status"],"Open")
        self.assertIsNone(reopened["alias"])
        self.assertNotIn("library",str(self.table.rows))
        self.assertRaises(Rejected,self.call,"scribe","message",id=key,body="Hello")
        self.call("scribe","accept",id=key,revision=reopened["updated"])
        self.assertEqual(self.call("student")["requests"][0]["status"],"Accepted")

    def test_private_group_follows(self):
        name = "Topic: Exam scribes"
        self.assertEqual(self.call("member","groups"), {"savedGroups":[]})
        self.assertRaises(Rejected,self.call,"member","followGroup",group="City: 1234567890")
        self.assertRaises(Rejected,self.call,"member","followGroup",group="Train 12345 on 31 Feb 2027")
        self.assertEqual(self.call("member","followGroup",group=name)["savedGroups"],[name])
        self.assertEqual(self.call("member","followGroup",group="Topic: exam scribes")["savedGroups"],[name])
        self.assertEqual(self.call("member","groups")["savedGroups"],[name])
        self.assertEqual(self.call("other","groups")["savedGroups"],[])
        self.assertEqual(self.call("staff","groups")["savedGroups"],[])
        self.assertNotIn(name,str(self.call("staff")))
        self.assertEqual(self.call("member","unfollowGroup",group=name)["savedGroups"],[])

    def test_report_moderation_and_restriction(self):
        self.call("helper","accept",id=self.id)
        self.call("member","message",id=self.id,body="Private meeting point")
        request = self.call("member")["requests"][0]
        self.assertRaises(Rejected,self.call,"other","report",id=self.id,revision=request["updated"],reason="Unsafe conduct")
        self.assertRaises(Rejected,self.call,"member","report",id=self.id,revision=request["updated"],reason="phone 1234567890")
        self.call("member","report",id=self.id,revision=request["updated"],reason="Unsafe conduct")
        self.assertRaises(Rejected,self.call,"member","report",id=self.id,revision=request["updated"],reason="Unsafe conduct")
        own = self.call("member")["reports"][0]
        self.assertFalse(own["canReview"])
        self.assertNotIn("targetProfile",own)
        self.assertFalse(self.call("helper")["reports"])
        self.assertFalse(self.call("other")["reports"])
        self.assertFalse(self.call("member")["requests"][0]["reportable"])
        staff = self.call("staff")
        report = staff["reports"][0]
        self.assertNotIn("Private meeting point", str(staff))
        self.assertTrue(report["canReview"])
        p = report["targetProfile"]
        args = dict(id=p["id"],reportId=report["id"],revision=p["updated"])
        self.assertRaises(Rejected,self.call,"member","restrictVolunteer",**args)
        self.call("staff","restrictVolunteer",**args)
        self.assertRaises(Rejected,self.call,"helper","register",alias="Friend",city="Kanpur",topic="Education",slot="Morning")
        self.assertRaises(Rejected,self.call,"helper","resume",id=p["id"])
        self.assertEqual(self.call("helper")["profiles"][0]["status"],"Restricted")
        self.assertRaises(Rejected,self.call,"member","reviewReport",id=report["id"],revision=report["updated"])
        self.call("staff","reviewReport",id=report["id"],revision=report["updated"])
        self.assertEqual(self.call("member")["reports"][0]["status"],"Reviewed")
        report = self.call("staff")["reports"][0]
        p = report["targetProfile"]
        self.call("staff","restoreVolunteer",id=p["id"],reportId=report["id"],revision=p["updated"])
        p = next(p for p in self.call("helper")["profiles"] if p["mine"])
        self.assertEqual(p["status"],"In review")
        self.call("staff","approve",id=p["id"],revision=p["revision"])
        self.assertEqual(next(p for p in self.call("helper")["profiles"] if p["mine"])["status"],"Active")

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

from organizations import transact,IST,Rejected,datetime
from test_network import Table
import unittest

class Portal(unittest.TestCase):
    def test_permissions(self):
        table=Table()
        def run(sub,action="list",**kw):
            return transact(table,dict(action=action,**kw),sub,sub.startswith("staff"),datetime(2026,12,18,tzinfo=IST))
        org=dict(name="College club",url="https://club.example",category="College",city="Kanpur")
        post=dict(title="Workshop",category="Free learning",details="Ramp at entry",url="https://club.example/course",until="2026-12-25")
        run("staff1","register",**org)
        def key():
            o=run("staff2")["rows"][0]
            return dict(id=o["id"],version=o["version"])
        stale=key()
        for who in ["staff1","reader"]:
            with self.assertRaises(Rejected):
                run(who,"approve",**key())
        with self.assertRaises(Rejected):
            run("staff1","post",**key(),**post)
        run("staff2","approve",**key())
        for url in ["https://club.example@evil.example","https://other.example","javascript:alert(1)"]:
            with self.assertRaises(Rejected):
                run("staff1","post",**key(),**(post|dict(url=url)))
        run("staff1","post",**key(),**post)
        self.assertFalse(run("reader")["rows"])
        item=run("staff2")["rows"][0]["listings"][0]["id"]
        run("staff2","approve",item=item,**key())
        self.assertEqual(len(run("reader")["rows"]),1)
        run("reader","report",item=item,reason="Access issue",**key())
        self.assertNotIn("reports",run("reader")["rows"][0]["listings"][0])
        with self.assertRaises(Rejected):
            run("staff2","remove",**stale)
        run("staff2","remove",**key())
        self.assertFalse(run("reader")["rows"])
        run("staff2","restore",**key())
        with self.assertRaises(Rejected):
            run("reader","withdraw",item=item,**key())
        run("staff1","close",**key())
        self.assertFalse(run("staff2")["rows"])

if __name__=="__main__":
    unittest.main()

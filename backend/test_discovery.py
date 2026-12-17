from datetime import datetime
import unittest
from discovery import transact, Rejected, IST
from test_network import Table

class Discovery(unittest.TestCase):
    def test_flow(self):
        for kind in ["map","events"]:
            table=Table()
            def run(user, action="list", **kw):
                return transact(table,dict(kind=kind,action=action,**kw),user,user=="staff",datetime(2026,12,18,10,tzinfo=IST))
            entry=dict(city="Kanpur",area="Campus",venue="Library",day="2026-12-18",title="Workshop",
                       time="15:00",organizer="Club",note="Use east gate",access=["Yes"]+["Unknown"]*4)
            for bad in (dict(note="x@example.org"),dict(access=[]),dict(day="2025-01-01")):
                with self.assertRaises(Rejected):
                    run("author","submit",**(entry|bad))
            run("author","submit",**entry)
            self.assertEqual(run("reader")["rows"],[])
            pending=run("staff")["rows"][0]
            self.assertNotIn("owner",pending)
            key=dict(id=pending["id"],version=1)
            for user in ["author","reader"]:
                with self.assertRaises(Rejected):
                    run(user,"approve",**key)
            run("staff","approve",**key)
            self.assertEqual(run("reader")["rows"][0]["status"],"Published")
            with self.assertRaises(Rejected):
                run("author","remove",**key)
            key.update(version=2)
            with self.assertRaises(Rejected):
                run("reader","remove",**key)
            run("author","remove",**key)
            self.assertFalse(run("staff")["rows"])
            self.assertNotIn("note",table.rows[key["id"]])
            run("staff","submit",**entry)
            with self.assertRaises(Rejected):
                run("staff","approve",id=run("staff")["rows"][0]["id"],version=1)

if __name__=="__main__":
    unittest.main()

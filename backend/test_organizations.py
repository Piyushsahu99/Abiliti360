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

class Pages(Table):
    def __init__(self):
        super().__init__()
        self.scans = []
        self.reads = []

    def get_item(self, Key, **kwargs):
        self.reads.append(Key)
        return super().get_item(Key, **kwargs)

    def scan(self, **params):
        self.scans.append(params)
        ids = sorted(self.rows)
        if "ExclusiveStartKey" in params:
            ids = ids[ids.index(params["ExclusiveStartKey"]["id"]) + 1:]
        limit = params.get("Limit", 25)
        page = {"Items": [self.rows[k] for k in ids[:limit]]}
        if len(ids) > limit:
            page["LastEvaluatedKey"] = {"id": ids[limit - 1]}
        return page


class ScopedReads(unittest.TestCase):
    def setUp(self):
        self.table = Pages()
        self.now = datetime(2026, 12, 18, tzinfo=IST)
        for i in range(56):
            transact(self.table, dict(action="register", name="Partner " + str(i),
                     url="https://club.example", city="Kanpur", category="NGO"), str(i), False, self.now)
        self.table.reads.clear()

    def read(self, scope, staff=False, **params):
        return transact(self.table, dict(action="list", scope=scope, **params), "0", staff, self.now)

    def test_owner_reads_one_key_ignores_supplied_id(self):
        rows = self.read("mine", True, id="a"*64)["rows"]
        self.assertEqual([r["name"] for r in rows], ["Partner 0"])
        self.assertEqual(self.table.reads, [{"id": rows[0]["id"]}])
        self.table.rows[rows[0]["id"]]["status"] = "Closed"
        self.assertEqual(self.read("mine")["rows"], [])
        self.assertFalse(self.table.scans)

    def test_moderation_revalidates_role_and_bounds_pages(self):
        page = self.read("moderation", True)
        self.assertEqual(len(page["rows"]), 25)
        self.assertFalse(self.read("moderation", cursor=page["cursor"])["rows"])
        self.assertEqual(len(self.table.scans), 1)
        rows = page["rows"][:]
        while page["cursor"]:
            page = self.read("moderation", True, cursor=page["cursor"])
            rows.extend(page["rows"])
        self.assertEqual(len({r["id"] for r in rows}), 56)
        self.assertEqual([x["Limit"] for x in self.table.scans], [25, 25, 25])

    def test_empty_first_page_and_public_fields(self):
        org = self.table.rows[sorted(self.table.rows)[26]]
        post = dict(id="test",title="Training",status="Approved",category="Free learning",
                    details="Accessible",url="https://club.example/course",until="2026-12-18",
                    reports=["Access issue"],internal="private")
        org.update(status="Approved",internal="private",
                   listings=[post,dict(post,status="Pending"),dict(post,until="2026-12-17")])
        first = self.read("published", True)
        self.assertEqual(first["rows"], [])
        self.assertTrue(first["cursor"])
        second = self.read("published", True, cursor=first["cursor"])
        self.assertEqual(len(second["rows"]), 1)
        self.assertEqual(len(second["rows"][0]["listings"]), 1)
        self.assertNotIn("private", str(second))
        self.assertNotIn("reports", str(second))
        self.assertEqual(len(self.read("legacy", True)["rows"]), 56)

    def test_reject_bad_scope_or_cursor_before_scan(self):
        for name, value in [("mine", "a"*64), ("published", "bad"), ("moderation", []), ("other", None)]:
            with self.assertRaises(Rejected):
                self.read(name, True, cursor=value)
        self.assertFalse(self.table.scans)


if __name__=="__main__":
    unittest.main()

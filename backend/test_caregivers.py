import unittest
from test_network import Table
from caregivers import IST, datetime, timedelta, transact, Rejected


class Care(unittest.TestCase):
    def test_permissions(self):
        now = datetime.now(IST)
        table = Table()
        def run(user, action, **data):
            return transact(table, dict(data, action=action), user, now)
        def board():
            row = run("a", "list")["boards"][0]
            return dict(label=row["label"],id=row["id"], version=row["version"])
        invite = run("a","invite")["code"]
        self.assertRaises(Rejected, run, "a","join",code=invite)
        code = run("b","join",code=invite)["code"]
        self.assertRaises(Rejected, run,"c","join",code=invite)
        self.assertRaises(Rejected, run,"a","confirm",code="wrong",**board())
        task = dict(title="Check in",due=now.date().isoformat())
        self.assertRaises(Rejected, run,"a","add",**board(),**task)
        run("a","confirm",code=code,**board())
        self.assertRaises(Rejected, run,"b","add",**board(),**task)
        run("a","add",**board(),**task)
        self.assertFalse(run("c","list")["boards"])
        self.assertRaises(Rejected, run,"c","end",**board())
        key = run("b","list")["boards"][0]["tasks"][0]["key"]
        old = board()
        run("b","toggle",task=key,**old)
        self.assertRaises(Rejected, run,"a","remove",task=key,**old)
        run("b","end",**board())
        self.assertFalse(run("a","list")["boards"])
        invite = run("a","invite")["code"]
        now += timedelta(minutes=31)
        self.assertRaises(Rejected, run,"c","join",code=invite)


if __name__ == "__main__":
    unittest.main()

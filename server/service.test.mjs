import { test } from "node:test";
import assert from "node:assert/strict";
import { service } from "./service.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("Local sessions, isolation, consent revocation, expiry and persistence", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "a360-")),
    file = join(dir, "test.db");
  let db = service(file);
  t.after(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const login = (key) => db.act({ action: "login", key }, "").session;
  const member = () =>
    db.act({ action: "signup", consent: true, role: "admin" }, "");
  const a = member(),
    b = member(),
    c = member();
  assert.equal(a.data.role, "member");
  const view = (s) => db.act({ action: "state" }, s).data;
  assert.throws(() => db.act({ action: "signup" }, ""), /Consent/);
  const req = { action: "share", viewer: b.data.id, event: "walker" };
  assert.throws(() => db.act(req, a.session), /share/);
  req.consent = true;
  db.act(req, a.session);
  db.close();
  db = service(file);
  assert.equal(view(b.session).shares.length, 1);
  assert.equal(view(c.session).shares.length, 0);
  db.act({ ...req, action: "revoke" }, a.session);
  assert.equal(view(b.session).shares.length, 0);
  db.act(req, a.session);
  db.act({ action: "logout" }, a.session);
  assert.equal(view(a.session).id, undefined);
  const later = Date.now() + 86400001;
  t.mock.method(Date, "now", () => later);
  assert.equal(view(b.session).id, undefined);
  assert.equal(view(login(b.data.key)).shares.length, 0);
  db.act({ action: "delete", confirm: true }, login(a.data.key));
  assert.throws(() => login(a.data.key), /Invalid/);
});
test("Only a moderator can publish an organization notice or withdraw it", (t) => {
  const db = service(":memory:");
  t.after(() => db.close());
  const actor = (role) => {
    const { session } = db.act(
      { action: "login", key: db.issue(role).key },
      "",
    );
    return (action = "state", data = {}) =>
      db.act({ action, ...data }, session).data;
  };
  const org = actor("organization"),
    admin = actor("admin"),
    member = actor("member");
  assert.throws(() => member("submit", { event: "code" }), /Organization/);
  assert.throws(() => org("submit", { event: "invalid" }), /listed/);
  const notice = org("submit", { event: "code" }).notices[0].id;
  assert.equal(member().notices.length, 0);
  const req = { notice, decision: "Approved" };
  assert.throws(() => org("review", req), /Admin/);
  admin("review", req);
  assert.equal(member().notices.length, 1);
  assert.throws(() => admin("review", req), /changed/);
  admin("review", { notice, decision: "Withdrawn" });
  assert.equal(member().notices.length, 0);
  assert.equal(admin().audit.length, 2);
  assert.equal(org().audit.length, 0);
});

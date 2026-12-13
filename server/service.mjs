import { DatabaseSync } from "node:sqlite";
import { randomBytes, createHash } from "node:crypto";
import events from "../src/services/events.json" with { type: "json" };
const token = () => randomBytes(24).toString("hex");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const valid = (id) => events.some((e) => e.id === id);
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};

export function service(file) {
  const db = new DatabaseSync(file);
  db.exec(`
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS people(id TEXT PRIMARY KEY,keyhash TEXT UNIQUE,role TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,person TEXT REFERENCES people ON DELETE CASCADE,expires INTEGER);
 CREATE TABLE IF NOT EXISTS shares(owner TEXT REFERENCES people ON DELETE CASCADE,viewer TEXT REFERENCES people ON DELETE CASCADE,event TEXT,expires INTEGER,PRIMARY KEY(owner,viewer,event));
 CREATE TABLE IF NOT EXISTS notices(id INTEGER PRIMARY KEY,creator TEXT REFERENCES people ON DELETE CASCADE,event TEXT,decision TEXT,UNIQUE(creator,event));
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT,notice INTEGER,decision TEXT,at INTEGER);
 `);
  const q = (sql) => db.prepare(sql);
  function issue(role) {
    const key = token(),
      id = randomBytes(6).toString("hex");
    q("INSERT INTO people VALUES(?,?,?)").run(id, hash(key), role);
    return { id, key };
  }
  function state(user) {
    const notices = q(
      "SELECT * FROM notices WHERE creator=? OR decision='Approved' OR ?='admin' ORDER BY id DESC",
    ).all(user.id, user.role);
    const shares = q("SELECT * FROM shares WHERE owner=? OR viewer=?").all(
      user.id,
      user.id,
    );
    const audit =
      user.role === "admin"
        ? q("SELECT * FROM audit ORDER BY id DESC LIMIT 20").all()
        : [];
    return { id: user.id, role: user.role, notices, shares, audit };
  }
  function act(body, cookie) {
    const { action, key, event, viewer, notice, decision } = body;
    const now = Date.now();
    q("DELETE FROM sessions WHERE expires<=?").run(now);
    q("DELETE FROM shares WHERE expires<=?").run(now);
    const current = q(
      "SELECT id,role FROM sessions JOIN people ON sessions.person=people.id WHERE hash=?",
    ).get(hash(cookie));
    if (action === "signup" || action === "login") {
      if (current) fail(409, "Sign out before switching accounts.");
      if (action === "signup" && body.consent !== true)
        fail(400, "Consent is required.");
      const created = action === "signup" ? issue("member") : null;
      const secret = created?.key ?? key;
      if (typeof secret !== "string") fail(400, "Enter a demo key.");
      const user = q("SELECT id,role FROM people WHERE keyhash=?").get(
        hash(secret),
      );
      if (!user) fail(401, "Invalid demo key.");
      const session = token();
      q("INSERT INTO sessions VALUES(?,?,?)").run(
        hash(session),
        user.id,
        now + 3600000,
      );
      return { session, data: { ...state(user), key: created?.key } };
    }
    if (action === "state") return { data: current ? state(current) : {} };
    if (!current) fail(401, "Sign in again.");
    const { role, id } = current;
    if (action === "logout" || action === "delete") {
      if (action === "delete") {
        if (role !== "member" || body.confirm !== true)
          fail(403, "Confirm deletion of a member account.");
        q("DELETE FROM people WHERE id=?").run(id);
      } else q("DELETE FROM sessions WHERE hash=?").run(hash(cookie));
      return { session: "", data: {} };
    }
    if (action === "share" || action === "revoke") {
      if (role !== "member") fail(403, "Member access required.");
      if (
        !valid(event) ||
        typeof viewer !== "string" ||
        viewer === id ||
        !q("SELECT id FROM people WHERE role='member' AND id=?").get(viewer)
      )
        fail(400, "Choose another demo member and a listed event.");
      if (action === "share") {
        if (body.consent !== true)
          fail(400, "Choose to share this event first.");
        q("INSERT OR REPLACE INTO shares VALUES(?,?,?,?)").run(
          id,
          viewer,
          event,
          now + 86400000,
        );
      } else
        q("DELETE FROM shares WHERE owner=? AND viewer=? AND event=?").run(
          id,
          viewer,
          event,
        );
    } else if (action === "submit") {
      if (role !== "organization") fail(403, "Organization access required.");
      if (!valid(event)) fail(400, "Choose a listed event.");
      if (
        !q(
          "INSERT OR IGNORE INTO notices(creator,event,decision) VALUES(?,?,'Pending')",
        ).run(id, event).changes
      )
        fail(409, "Already submitted.");
    } else if (action === "review") {
      if (role !== "admin") fail(403, "Admin access required.");
      if (
        !Number.isSafeInteger(notice) ||
        !["Approved", "Rejected", "Withdrawn"].includes(decision)
      )
        fail(400, "Invalid review.");
      db.exec("BEGIN IMMEDIATE");
      try {
        const from = decision === "Withdrawn" ? "Approved" : "Pending";
        if (
          !q("UPDATE notices SET decision=? WHERE id=? AND decision=?").run(
            decision,
            notice,
            from,
          ).changes
        )
          fail(409, "Notice changed. Refresh the queue.");
        q("INSERT INTO audit(actor,notice,decision,at) VALUES(?,?,?,?)").run(
          id,
          notice,
          decision,
          now,
        );
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } else fail(400, "Unknown action.");
    return { data: state(current) };
  }
  return { act, issue, close: () => db.close() };
}

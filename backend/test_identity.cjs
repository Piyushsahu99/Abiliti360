const assert = require("node:assert/strict");
const review = require("./identity.cjs");
const crypto = require("node:crypto");
async function test() {
  const table = new Map();
  let now = 1797584450;
  const call = (body, user = "member", groups = []) =>
    review(
      body,
      user,
      groups,
      async (k) => table.get(k),
      async (row, guard) => {
        const old = table.get(row.id);
        if (old)
          assert.equal(guard.ExpressionAttributeValues[":r"].S, old.revision);
        else
          assert.equal(guard.ConditionExpression, "attribute_not_exists(id)");
        table.set(row.id, row);
      },
      now,
      (x) => crypto.createHash("sha256").update(x).digest("hex"),
      () => crypto.randomBytes(16).toString("hex"),
    );
  const status = () => call({ action: "identityStatus" });
  const start = () => call({ action: "identityStart", consent: true });
  const approve = (
    code,
    until = "2027-01-01",
    user = "staff",
    groups = ["Moderator"],
  ) =>
    call(
      { action: "identityApprove", code, checked: true, until },
      user,
      groups,
    );
  assert.equal((await call({ action: "identityStart" })).status, 409);
  const first = (await start()).data.code;
  now += 601;
  assert.equal((await approve(first)).status, 403);
  const code = (await start()).data.code;
  assert.equal((await approve(code, undefined, "member")).status, 403);
  assert.equal((await approve(code, undefined, "other", [])).status, 403);
  assert.equal((await approve(code, "2020-02-10")).status, 400);
  assert.equal((await approve(code, "2027-02-30")).status, 400);
  assert.equal((await status()).data.verified, false);
  assert.equal((await approve(code)).status, 200);
  assert.equal((await approve(code)).status, 409);
  assert.equal((await status()).data.verified, true);
  assert.equal((await start()).status, 409);
  await call({ action: "identityRemove" });
  assert.equal((await status()).data.verified, false);
  const next = (await start()).data.code;
  await approve(next);
  now += 365 * 86400;
  assert.equal((await status()).data.verified, false);
  console.log(
    "Review consent, roles, expiry, replay, self-approval and removal passed",
  );
}
test();

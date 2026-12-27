const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const trust = require("./trust.cjs");
async function test() {
  const table = new Map(),
    hash = (s) => crypto.createHash("sha256").update(s).digest("hex");
  const member = hash("member");
  const post = {
    id: new Date().toISOString() + "_" + crypto.randomUUID(),
    kind: "Post",
  };
  const opts = {
    now: 100,
    get: async (k) => table.get(k),
    hash,
    put: async (row, guard) => {
      assert.equal(
        table.get(row.id)?.revision,
        guard.ExpressionAttributeValues?.[":r"].S,
      );
      table.set(row.id, row);
    },
    batch: async (c, keys) =>
      c
        ? [{ ...post, owner: "member#Post", state: "published" }]
        : keys.map((k) => table.get(k.id)).filter(Boolean),
  };
  const call = (action, data = {}, user = member) =>
    trust({ action, ...data }, user, opts);
  const show = () => call("trustShare", { visible: true });
  const badges = async () =>
    (await call("trustBadges", { entries: [post] }))[1].badges;
  assert.equal((await show())[0], 400);
  assert.equal((await call("trustStart", { consent: true }))[0], 409);
  opts.credentials = async () => ({
    client_id: "demo",
    client_secret: "dummy",
  });
  const start = async () =>
    new URL((await call("trustStart", { consent: true }))[1].url).searchParams;
  let query = await start();
  const finish = (user) =>
    call("trustFinish", { code: "test", state: query.get("state") }, user);
  assert.equal((await finish("another"))[0], 403);
  assert.equal(
    (await call("trustFinish", { code: "test", state: "bad" }))[0],
    403,
  );
  let verified = "N";
  opts.send = async (url, { body }) => {
    assert.equal(
      crypto
        .createHash("sha256")
        .update(body.get("code_verifier"))
        .digest("base64url"),
      query.get("code_challenge"),
    );
    return {
      ok: true,
      json: async () => ({
        access_token: "private",
        digilockerid: crypto.randomUUID(),
        eaadhaar: verified,
      }),
    };
  };
  assert.equal((await finish())[0], 403);
  query = await start();
  verified = "Y";
  assert.equal((await finish())[0], 200);
  assert.equal((await finish())[0], 409);
  assert.deepEqual(await badges(), {});
  assert.equal((await show())[0], 200);
  assert((await badges())[post.id] > 100);
  assert(!JSON.stringify([...table.values()]).includes("private"));
  await call("trustRemove");
  assert.deepEqual(await badges(), {});
  table.set("identity:" + member, {
    id: "identity:" + member,
    revision: "verified",
    state: "approved",
    expires: 110,
  });
  await show();
  assert.equal((await badges())[post.id], 110);
  const pwd = async () => (await call("trustBadges",{entries:[post]}))[1].pwdBadges;
  assert.deepEqual(await pwd(), {});
  assert.equal((await call("trustSharePwd",{visible:true}))[0],400);
  assert.equal((await call("trustSharePwd",{visible:true,consent:true}))[0],200);
  assert.equal((await pwd())[post.id],110);
  assert.equal((await call("trustSharePwd",{visible:false}))[0],200);
  assert.deepEqual(await pwd(),{});
  await call("trustSharePwd",{visible:true,consent:true});
  await call("trustShare",{visible:false});
  assert.deepEqual(await pwd(),{});
  await show();
  assert.deepEqual(await pwd(),{});
  await call("trustSharePwd",{visible:true,consent:true});
  opts.now = 111;
  assert.deepEqual(await badges(), {});
  assert.deepEqual(await pwd(), {});
  console.log(
    "PKCE, account binding, replay, unconfirmed token, opt-in badges, removal and expiry passed",
  );
}
test();


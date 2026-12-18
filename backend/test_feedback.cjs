const feedback = require("./feedback.cjs"),
  assert = require("node:assert/strict");
async function test() {
  const table = new Map();
  const env = {
    get: async (id) => table.get(id),
    put: async (row) => table.set(row.id, row),
    scan: async () => [...table.values()],
    now: 1234,
    uuid: () => require("crypto").randomUUID(),
  };
  const call = (action, data = {}, user = "personA", groups = []) =>
    feedback({ action, ...data }, user, groups, env);
  const review = { type: "review", rating: 4, message: "Useful guides" };
  assert.equal((await call("feedbackSave", { ...review, rating: 6 }))[0], 400);
  assert.equal(
    (await call("feedbackSave", { ...review, message: "1234567890" }))[0],
    400,
  );
  await call("feedbackSave", review);
  await call("feedbackSave", { ...review, rating: 5 });
  await call("feedbackSave", {
    type: "suggestion",
    message: "Add more cities",
  });
  assert.equal((await call("feedbackMine", {}, "personB"))[1].items.length, 0);
  assert.equal((await call("feedbackInbox", { role: "Moderator" }))[0], 403);
  const inbox = async () =>
    (await call("feedbackInbox", {}, "admin", ["Moderator"]))[1].items;
  assert.equal((await inbox()).length, 2);
  assert.equal((await inbox())[0].rating, 5);
  assert(!JSON.stringify(await inbox()).includes("personA"));
  await call("feedbackRemove", review);
  assert.equal((await inbox()).length, 1);
  await call("feedbackClear");
  assert.deepEqual(await inbox(), []);
  await call("feedbackSave", review);
  env.now += 180 * 86400;
  assert.deepEqual(await inbox(), []);
  console.log(
    "Feedback roles, isolation, rating, privacy, replacement, removal and expiry passed",
  );
}
test();

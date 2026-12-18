const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const practice = require("./practice.cjs");
async function run() {
  const records = new Map();
  const call = (action, user = "a", revision = null, data) =>
    practice(
      { action, revision, data },
      user,
      async (id) => records.get(id),
      async (row, guard) => {
        const last = records.get(row.id);
        if (last)
          assert.equal(guard.ExpressionAttributeValues[":r"].S, last.revision);
        else
          assert.equal(guard.ConditionExpression, "attribute_not_exists(id)");
        records.set(row.id, row);
      },
      async (id, r) => {
        assert.equal(records.get(id).revision, r);
        records.delete(id);
      },
      randomUUID,
    );
  const p = {
    done: [2],
    level: 2,
    nextLevel: 3,
    best: 4,
    quiz: {
      round: 1,
      answer: -1,
      score: 1,
      rounds: Array.from({ length: 5 }, () => ({
        options: ["a", "b", "c", "d"],
        correct: 2,
      })),
    },
  };
  for (const invalid of [
    { email: "sample" },
    { done: [0, 0] },
    { done: [6] },
    { quiz: { ...p.quiz, round: 9 } },
    { quiz: { ...p.quiz, rounds: [] } },
    { best: 9 },
    { nextLevel: 5 },
  ])
    assert.equal(
      (await call("practiceSave", "a", null, { ...p, ...invalid }))[0],
      400,
    );
  const [status, { revision }] = await call("practiceSave", "a", null, p);
  assert.equal(status, 200);
  assert.equal((await call("practiceGet", "b"))[1].revision, null);
  assert.deepEqual((await call("practiceGet"))[1].data, p);
  assert.equal((await call("practiceSave", "a", null, p))[0], 409);
  assert.equal((await call("practiceSave", "a", revision, p))[0], 200);
  assert.equal((await call("practiceSave", "a", revision, p))[0], 409);
  await call("practiceDelete");
  assert.equal(records.size, 0);
  console.log(
    "Practice validation, account isolation, revision conflicts and removal passed",
  );
}
run();

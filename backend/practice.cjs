async function practice(body, user, get, put, remove, uuid) {
  const id = "practice:" + user;
  const row = await get(id);
  if (body.action === "practiceGet")
    return [
      200,
      row ? { data: row.data, revision: row.revision } : { revision: null },
    ];
  if (body.action === "practiceDelete") {
    if (row) await remove(id, row.revision);
    return [200, {}];
  }
  if (body.action !== "practiceSave") return [400, {}];
  if (body.revision !== (row?.revision ?? null)) return [409, {}];
  const range = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const keys = (obj, allowed) =>
    obj &&
    typeof obj === "object" &&
    !Array.isArray(obj) &&
    Object.keys(obj).every((k) => allowed.includes(k));
  const p = body.data;
  if (
    !keys(p, ["done", "level", "nextLevel", "best", "quiz"]) ||
    !Array.isArray(p.done) ||
    p.done.length > 6 ||
    new Set(p.done).size !== p.done.length ||
    !p.done.every((v) => range(v, 0, 5)) ||
    !range(p.level, 0, 5) ||
    !range(p.nextLevel, 1, Math.min(p.level + 1, 5)) ||
    !(p.best === null || range(p.best, 0, 5))
  )
    return [400, {}];
  const q = p.quiz;
  if (
    q !== undefined &&
    (!keys(q, ["round", "answer", "score", "rounds"]) ||
      !range(q.round, 0, 4) ||
      !range(q.answer, -1, 3) ||
      !range(q.score, 0, q.round + Number(q.answer !== -1)) ||
      !Array.isArray(q.rounds) ||
      q.rounds.length !== 5 ||
      !q.rounds.every(
        (r) =>
          keys(r, ["options", "correct"]) &&
          range(r.correct, 0, 3) &&
          Array.isArray(r.options) &&
          r.options.length === 4 &&
          new Set(r.options).size === 4 &&
          r.options.every((o) => typeof o === "string" && /^[a-z]$/.test(o)),
      ))
  )
    return [400, {}];
  const revision = uuid();
  await put(
    { id, data: p, revision },
    row
      ? {
          ConditionExpression: "revision = :r",
          ExpressionAttributeValues: { ":r": { S: row.revision } },
        }
      : { ConditionExpression: "attribute_not_exists(id)" },
  );
  return [200, { revision }];
}
module.exports = practice;

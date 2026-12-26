import assert from "node:assert/strict";
import { stack } from "./stack.mjs";
import { models, fields } from "./models.mjs";
const fail = () => {
  throw new Error("Rejected");
};
const util = {
  unauthorized: fail,
  error: fail,
  autoId: () => "item",
  time: { nowISO8601: () => "2026-12-14T00:00:00Z" },
  dynamodb: { toMapValues: (x) => x },
  matches: (re, s) => new RegExp("^" + re + "$").test(s),
};
const source = stack.Mappings.SourceCode.Unit.Body;
const { request, response } = new Function(
  "util",
  source.replace(/^import .*?;/, "").replaceAll("export function", "function") +
    "\nreturn {request,response}",
)(util);
function run(fieldName, args, sub = "one", groups = []) {
  return request({ info: { fieldName }, identity: { sub, groups }, args });
}
const staff = ["Moderator"];
assert.equal(Object.keys(models).length, 23);
for (const [kind, [access, required]] of Object.entries(models)) {
  const data = Object.fromEntries(
    fields(required).map((f) => [
      f,
      f === "url"
        ? "https://example.org"
        : f === "start"
          ? "2026-12-14"
          : f === "end"
            ? "2026-12-15"
            : "sample",
    ]),
  );
  const op = "create" + kind;
  assert.throws(() => run("queue", { kind }));
  assert.throws(() => run("decide", { kind, id: "x", approve: true }));
  assert.throws(() => run("mine", { kind }, ""));
  if (access === "system") {
    assert(!stack.Resources["Resolve" + op]);
    assert.throws(() => run(op, { data }));
    continue;
  }
  const a = run("mine", { kind, limit: 1000, nextToken: "next" });
  const b = run("mine", { kind }, "two");
  assert.notEqual(
    a.query.expressionValues[":key"],
    b.query.expressionValues[":key"],
  );
  assert.equal(a.limit, 50);
  assert.equal(a.nextToken, "next");
  if (access === "staff") assert.throws(() => run(op, { data }));
  const item = run(op, { data }, "one", staff);
  assert.equal(item.attributeValues.owner, "one#" + kind);
  assert.equal(item.condition.expression, "attribute_not_exists(id)");
  const deletion = run("removeMine", { kind, id: item.key.id }, "two");
  assert.notEqual(
    deletion.condition.expressionValues[":owner"],
    item.attributeValues.owner,
  );
  if (access === "review" || access === "queue") {
    assert.equal(
      run("queue", { kind }, "mod", staff).query.expressionValues[":key"],
      item.attributeValues.bucket,
    );
    const mutation = run(
      "decide",
      { kind, id: "x", approve: true },
      "mod",
      staff,
    );
    assert.equal(
      mutation.condition.expressionValues[":pending"],
      item.attributeValues.bucket,
    );
    assert.equal(
      mutation.update.expressionValues[":bucket"],
      access === "review" ? "published#" + kind : undefined,
    );
  } else
    assert.throws(() =>
      run("decide", { kind, id: "x", approve: true }, "mod", staff),
    );
  if (access === "queue" || access === "private")
    assert.throws(() => run("shared", { kind }));
  else
    assert.equal(
      run("shared", { kind }).query.expressionValues[":key"],
      "published#" + kind,
    );
}
assert.throws(() => run("createProfile", { data: { alias: "  " } }));
assert.throws(() =>
  run("createOpportunitySubmission", { data: { url: "javascript:void(0)" } }),
);
assert.throws(() =>
  run("createEquipmentReservation", {
    data: { start: "2026-12-15", end: "2026-12-14" },
  }),
);
assert.throws(() => response({ error: { message: "private" } }));
assert(!stack.Resources.Schema.Properties.Definition.includes("owner:"));
assert.equal(
  stack.Resources.Api.Properties.AuthenticationType,
  "AMAZON_COGNITO_USER_POOLS",
);
assert(Buffer.byteLength(JSON.stringify(stack)) < 51200);
console.log(
  "Passed 23 model policy checks, validation, pagination and resolver generation",
);

assert.throws(() =>
  run("createPost", {
    data: { title: "PNR 1234567890", body: "Help", topic: "Travel" },
  }),
);
assert(
  run("createPost", {
    data: {
      title: "Need assistance",
      body: "Step-free station access",
      topic: "Travel",
      region: "Train 12345 on 26 Dec 2026",
    },
  }),
);

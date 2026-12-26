// Embedded into each AppSync unit resolver by stack.mjs.
// The generated module supplies util and the model registry.
export function request(ctx) {
  const sub = ctx.identity?.sub;
  if (!sub) util.unauthorized();
  const groups = ctx.identity.groups ?? [];
  const staff =
    groups.includes("Moderator") || groups.includes("Administrator");
  const op = ctx.info.fieldName;
  const { id, approve, data, nextToken, limit } = ctx.args;
  const creating = op.startsWith("create");
  const kind = creating ? op.slice(6) : ctx.args.kind;
  const model = models[kind];
  if (!model) util.unauthorized();
  const policy = model[0];
  const owner = sub + "#" + kind;
  const pending = "pending#" + kind;
  const published = "published#" + kind;
  const map = (value) => util.dynamodb.toMapValues(value);
  if (op === "mine" || op === "shared" || op === "queue") {
    if (
      policy === "system" ||
      (op === "queue" &&
        (!staff || !(policy === "review" || policy === "queue"))) ||
      (op === "shared" && !(policy === "review" || policy === "staff"))
    )
      util.unauthorized();
    const mine = op === "mine";
    const partition = mine ? owner : op === "queue" ? pending : published;
    return {
      operation: "Query",
      index: mine ? "ByOwner" : "ByState",
      query: {
        expression: "#k = :key",
        expressionNames: { "#k": mine ? "owner" : "bucket" },
        expressionValues: map({ ":key": partition }),
      },
      limit:
        limit > 50
          ? 50
          : limit !== null && limit !== undefined && limit < 1
            ? 1
            : (limit ?? 20),
      nextToken: nextToken ?? null,
      scanIndexForward: false,
    };
  }
  if (creating) {
    if (policy === "system" || (policy === "staff" && !staff))
      util.unauthorized();
    const clean = {};
    for (const key of Object.keys(data)) {
      const value = data[key];
      if (value !== null) {
        const text = value.trim();
        if (
          !text ||
          text.length > (key === "body" || key === "summary" ? 1500 : 350)
        )
          util.error("Invalid field: " + key, "Validation");
        if (
          key === "url" &&
          !util.matches("https://[A-Za-z0-9.-]+(/[^ ]*)?", text)
        )
          util.error("HTTPS URL required", "Validation");
        if (
          ["start", "end", "deadline"].includes(key) &&
          !util.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}", text)
        )
          util.error("Use YYYY-MM-DD", "Validation");
        if (
          ["Post", "Comment"].includes(kind) &&
          ["title", "body", "region"].includes(key) &&
          (util.matches(
            "[\\s\\S]*[0-9](?:[\\s().+\\-]*[0-9]){6}[\\s\\S]*",
            text,
          ) ||
            util.matches("[\\s\\S]*(@|https?://|www[.])[\\s\\S]*", text))
        )
          util.error(
            "Do not include PNR, phone numbers, identity numbers or links.",
            "Validation",
          );
        clean[key] = text;
      }
    }
    if (clean.start && clean.end && clean.end < clean.start)
      util.error("Invalid date range", "Validation");
    const created = util.time.nowISO8601();
    const key = { id: created + "_" + util.autoId(), kind };
    const item = {
      owner,
      created,
      data: JSON.stringify(clean),
      state: "private",
    };
    if (policy !== "private") {
      item.state = policy === "staff" ? "published" : "pending";
      item.bucket = policy === "staff" ? published : pending;
    }
    return {
      operation: "PutItem",
      key: map(key),
      attributeValues: map(item),
      condition: { expression: "attribute_not_exists(id)" },
    };
  }
  if (op === "removeMine" && policy !== "system") {
    return {
      operation: "DeleteItem",
      key: map({ id, kind }),
      condition: {
        expression: "#o = :owner",
        expressionNames: { "#o": "owner" },
        expressionValues: map({ ":owner": owner }),
      },
    };
  }
  if (op === "decide" && staff && (policy === "review" || policy === "queue")) {
    // Reports and untrusted submissions never enter the shared index.
    const publish = approve && policy === "review";
    return {
      operation: "UpdateItem",
      key: map({ id, kind }),
      condition: {
        expression: "#b = :pending",
        expressionNames: { "#b": "bucket" },
        expressionValues: map({ ":pending": pending }),
      },
      update: {
        expression: publish
          ? "SET #s = :state, #b = :bucket"
          : "SET #s = :state REMOVE #b",
        expressionNames: { "#s": "state", "#b": "bucket" },
        expressionValues: map(
          publish
            ? { ":state": "published", ":bucket": published }
            : { ":state": approve ? "reviewed" : "rejected" },
        ),
      },
    };
  }
  util.unauthorized();
}
export function response(ctx) {
  if (ctx.error) util.error("Request could not be completed", "RequestFailed");
  return ctx.result;
}

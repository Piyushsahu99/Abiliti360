async function feedback(
  body,
  user,
  groups,
  { get, put, scan, table, now, uuid },
) {
  const categories = ["review", "suggestion"];
  const id = (type) => "feedback:" + type + ":" + user;
  const valid = (r) => r?.expires > now && r.message;
  const clean = ({ type, message, rating, updated }) => ({
    type,
    message,
    rating,
    updated,
  });
  const guard = (old) =>
    old
      ? {
          ConditionExpression: "revision = :r",
          ExpressionAttributeValues: { ":r": { S: old.revision } },
        }
      : { ConditionExpression: "attribute_not_exists(id)" };
  if (body.action === "feedbackInbox") {
    if (!groups.some((g) => ["Moderator", "Administrator"].includes(g)))
      return [403, {}];
    const rows = await scan(table, [
      "id",
      "type",
      "message",
      "rating",
      "updated",
      "expires",
    ]);
    return [
      200,
      {
        items: rows
          .filter((r) => r.id.startsWith("feedback:") && valid(r))
          .sort((a, b) => b.updated - a.updated)
          .slice(0, 100)
          .map(clean),
      },
    ];
  }
  if (body.action === "feedbackMine") {
    const rows = await Promise.all(categories.map((t) => get(id(t))));
    return [200, { items: rows.filter(valid).map(clean) }];
  }
  if (body.action === "feedbackClear") {
    for (const type of categories) {
      const old = await get(id(type));
      if (old)
        await put(
          { id: id(type), revision: uuid(), expires: now + 60 },
          guard(old),
        );
    }
    return [200, {}];
  }
  const { type, message, rating } = body;
  if (!categories.includes(type)) return [400, {}];
  const old = await get(id(type));
  if (body.action === "feedbackRemove") {
    if (old)
      await put(
        { id: id(type), revision: uuid(), expires: now + 60 },
        guard(old),
      );
    return [200, {}];
  }
  if (
    body.action !== "feedbackSave" ||
    typeof message !== "string" ||
    message.trim().length < 3 ||
    message.length > 600 ||
    /@|https?:|www\.|(?:\p{N}[ .()-]*){7}/iu.test(message)
  )
    return [400, {}];
  if (
    type === "review" &&
    (!Number.isInteger(rating) || rating < 1 || rating > 5)
  )
    return [400, {}];
  const item = {
    id: id(type),
    type,
    message: message.trim(),
    rating: type === "review" ? rating : 0,
    revision: uuid(),
    updated: now,
    expires: now + 180 * 86400,
  };
  await put(item, guard(old));
  return [200, clean(item)];
}
module.exports = feedback;

// No document images, document identifiers, names or biometrics enter this flow.
async function review(body, user, groups, get, put, now, hash, random) {
  const id = "identity:" + user;
  const record = await get(id);
  const active = record?.expires > now;
  const result = (status = 200, data = {}) => ({ status, data });
  const replace = (item, current) =>
    put(
      item,
      current
        ? {
            ConditionExpression: "revision = :r",
            ExpressionAttributeValues: { ":r": { S: current.revision } },
          }
        : { ConditionExpression: "attribute_not_exists(id)" },
    );
  if (body.action === "identityStatus")
    return result(
      200,
      active && record.state === "approved"
        ? { verified: true, expires: record.expires }
        : { verified: false },
    );
  if (body.action === "identityRemove") {
    if (record)
      await replace(
        { id, revision: random(), state: "removed", expires: now + 60 },
        record,
      );
    return result();
  }
  if (body.action === "identityStart") {
    if (body.consent !== true || (active && record.state === "approved"))
      return result(409);
    const code = random().slice(0, 16);
    const revision = random(),
      expires = now + 600;
    await replace({
      id: "check:" + hash(code),
      subject: user,
      revision,
      expires,
    });
    await replace({ id, state: "pending", revision, expires }, record);
    return result(200, { code, expires });
  }
  if (
    body.action !== "identityApprove" ||
    !groups.some((g) => ["Moderator", "Administrator"].includes(g))
  )
    return result(403);
  if (
    body.checked !== true ||
    typeof body.code !== "string" ||
    typeof body.until !== "string" ||
    !/^([a-f0-9]{16})$/.test(body.code) ||
    !/^\d{4}-\d\d-\d\d$/.test(body.until)
  )
    return result(400);
  const end = Date.parse(body.until + "T00:00:00+05:30") / 1000 + 86400;
  if (
    !Number.isFinite(end) ||
    end <= now ||
    new Date((end - 86400 + 19800) * 1000).toISOString().slice(0, 10) !==
      body.until
  )
    return result(400);
  const ticket = await get("check:" + hash(body.code));
  if (!ticket || ticket.expires <= now || ticket.subject === user)
    return result(403);
  const target = await get("identity:" + ticket.subject);
  if (
    target?.state !== "pending" ||
    target.revision !== ticket.revision ||
    target.expires <= now
  )
    return result(409);
  const expires = Math.min(now + 365 * 86400, end);
  await replace(
    {
      id: target.id,
      revision: random(),
      state: "approved",
      reviewer: user,
      reviewed: now,
      expires,
    },
    target,
  );
  return result(200, { verified: true, expires });
}
module.exports = review;

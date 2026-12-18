async function trust(
  body,
  user,
  { get, put, batch, hash, now, credentials, send = fetch },
) {
  const crypto = require("node:crypto");
  const random = () => crypto.randomBytes(32).toString("base64url");
  const ok = (data = {}) => [200, data];
  const denied = (code = 400) => [code, {}];
  const save = (old, item) =>
    put(
      { ...item, revision: random() },
      old
        ? {
            ConditionExpression: "revision = :r",
            ExpressionAttributeValues: { ":r": { S: old.revision } },
          }
        : { ConditionExpression: "attribute_not_exists(id)" },
    );
  const approved = (r) => r?.state === "approved" && r.expires > now;
  if (body.action === "trustBadges") {
    const entries = body.entries;
    if (
      !Array.isArray(entries) ||
      !entries.length ||
      entries.length > 100 ||
      entries.some(
        (e) =>
          !["Post", "Comment"].includes(e?.kind) ||
          typeof e.id !== "string" ||
          !/^\d{4}-\d\d-\d\dT[0-9:.]+Z_[a-f0-9-]{36}$/i.test(e.id),
      )
    )
      return denied();
    const rows = await batch(
      true,
      entries.map(({ id, kind }) => ({ id, kind })),
    );
    const authors = new Map(
      rows
        .filter(
          (r) => r.state === "published" && r.owner?.endsWith("#" + r.kind),
        )
        .map((r) => [r.id, hash(r.owner.split("#")[0])]),
    );
    const keys = [...new Set(authors.values())].map((h) => ({
      id: "badge:" + h,
    }));
    const visible = new Map();
    if (keys.length) {
      const shares = await batch(false, keys);
      const active = shares.filter(
        (s) => s.expires > now && ["identity", "locker"].includes(s.source),
      );
      if (active.length) {
        const proofs = await batch(
          false,
          active.map((s) => ({ id: s.source + ":" + s.id.slice(6) })),
        );
        for (const s of active) {
          const h = s.id.slice(6);
          const proof = proofs.find((p) => p.id === s.source + ":" + h);
          if (approved(proof) && proof.revision === s.proof)
            visible.set(h, proof.expires);
        }
      }
    }
    return ok({
      badges: Object.fromEntries(
        [...authors]
          .filter(([, h]) => visible.has(h))
          .map(([id, h]) => [id, visible.get(h)]),
      ),
    });
  }
  const id = "locker:" + user;
  const badge = "badge:" + user;
  const [locker, review, share] = await Promise.all([
    get(id),
    get("identity:" + user),
    get(badge),
  ]);
  const source = approved(locker)
    ? "locker"
    : approved(review)
      ? "identity"
      : null;
  const proof = source === "locker" ? locker : review;
  const status = () => ({
    enabled: !!credentials,
    linked: approved(locker),
    reviewed: approved(review),
    expires: source ? proof.expires : null,
    visible:
      !!source &&
      share?.source === source &&
      share.proof === proof.revision &&
      share.expires > now,
  });
  if (body.action === "trustStatus") return ok(status());
  if (body.action === "trustShare") {
    if (typeof body.visible !== "boolean" || (body.visible && !source))
      return denied();
    await save(
      share,
      body.visible
        ? { id: badge, source, proof: proof.revision, expires: proof.expires }
        : { id: badge, expires: now + 60 },
    );
    return ok({ ...status(), visible: body.visible });
  }
  if (body.action === "trustRemove") {
    if (share) await save(share, { id: badge, expires: now + 60 });
    if (locker) await save(locker, { id, expires: now + 60 });
    return ok();
  }
  if (!credentials || approved(locker)) return denied(409);
  const base = "https://digilocker.meripehchaan.gov.in/public/oauth2/1/";
  const redirect_uri = "https://abiliti360.amplify.app/profile";
  if (body.action === "trustStart" && body.consent === true) {
    const { client_id } = await credentials();
    const state = random(),
      verifier = random();
    const code_challenge = crypto
      .createHash("sha256")
      .update(verifier)
      .digest("base64url");
    await save(locker, {
      id,
      state: "pending",
      nonce: hash(state),
      verifier,
      expires: now + 600,
    });
    return ok({
      url:
        base +
        "authorize?" +
        new URLSearchParams({
          response_type: "code",
          client_id,
          redirect_uri,
          state,
          code_challenge,
          code_challenge_method: "S256",
        }),
    });
  }
  if (
    body.action !== "trustFinish" ||
    locker?.state !== "pending" ||
    locker.expires <= now ||
    typeof body.state !== "string" ||
    hash(body.state) !== locker.nonce ||
    typeof body.code !== "string" ||
    !/^\S{1,2048}$/.test(body.code)
  )
    return denied(403);
  const used = { id, revision: random(), state: "used", expires: now + 600 };
  await put(used, {
    ConditionExpression: "revision = :r",
    ExpressionAttributeValues: { ":r": { S: locker.revision } },
  });
  const { client_id, client_secret } = await credentials();
  const response = await send(base + "token", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(7000),
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: body.code,
      client_id,
      client_secret,
      redirect_uri,
      code_verifier: locker.verifier,
    }),
  });
  if (!response.ok) return denied(403);
  const token = await response.json();
  if (
    typeof token.access_token !== "string" ||
    !token.access_token ||
    token.eaadhaar !== "Y" ||
    typeof token.digilockerid !== "string" ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token.digilockerid)
  )
    return denied(403);
  const expires = Math.min(
    now + 90 * 86400,
    Number(token.consent_valid_till ?? now + 90 * 86400),
  );
  if (!Number.isSafeInteger(expires) || expires <= now) return denied(403);
  await save(used, { id, state: "approved", expires });
  return ok();
}
module.exports = trust;

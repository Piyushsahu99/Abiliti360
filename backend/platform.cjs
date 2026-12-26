const crypto = require("node:crypto");
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const now = () => Math.floor(Date.now() / 1000);
const encode = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
function endpoint(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  return (
    /^https:\/\/(?:fcm\.googleapis\.com\/wp|fcm\.googleapis\.com\/fcm\/send|updates\.push\.services\.mozilla\.com\/wpush\/v[12]|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com\/w)\/[A-Za-z0-9_:.~%=?&+/-]+$/.test(
      value,
    ) && !value.includes("..")
  );
}
function keys() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  const { x, y } = publicKey.export({ format: "jwk" });
  return {
    id: "keys",
    secret: privateKey.export({ format: "pem", type: "pkcs8" }),
    public: Buffer.concat([
      Buffer.from([4]),
      Buffer.from(x, "base64url"),
      Buffer.from(y, "base64url"),
    ]).toString("base64url"),
  };
}
function authorization(url, key) {
  const payload =
    encode({ typ: "JWT", alg: "ES256" }) +
    "." +
    encode({
      aud: new URL(url).origin,
      exp: now() + 3600,
      sub: "https://abiliti360.amplify.app/",
    });
  const signature = crypto
    .sign("sha256", Buffer.from(payload), {
      key: key.secret,
      dsaEncoding: "ieee-p1363",
    })
    .toString("base64url");
  return "vapid t=" + payload + "." + signature + ", k=" + key.public;
}
function summary({ network, rentals, care, community, organizations }, time) {
  const totals = { help: 0, returned: 0, replies: 0, tasks: 0 };
  const changes = new Map();
  function add(user, id, state) {
    if (!user) return;
    const list = changes.get(user) || [];
    list.push(id + ":" + state);
    changes.set(user, list);
  }
  for (const r of network) {
    if (r.type === "read") continue;
    if (r.type === "request" && r.status === "Completed") totals.help++;
    for (const user of [r.owner, r.helper])
      if (user) add(hash(user), r.id, r.updated);
  }
  for (const r of rentals) {
    add(hash(r.owner), r.id, r.status);
    for (const b of r.bookings) {
      if (b.state === "Returned") totals.returned++;
      for (const u of [r.owner, b.borrower]) add(hash(u), b.id, b.state);
    }
  }
  for (const b of care) {
    if (b.expires <= time) continue;
    const today = new Date(time * 1000 + 19800000).toISOString().slice(0, 10);
    totals.tasks += b.tasks.filter((t) => t.done).length;
    for (const u of [b.id, b.helper]) {
      add(u, b.label, b.version);
      for (const t of b.tasks)
        if (!t.done && t.due <= today) add(u, t.key, "due");
    }
  }
  const byPost = new Map();
  for (const c of community) {
    if (c.kind === "Post" && c.state === "published")
      byPost.set(c.id, c.owner.split("#")[0]);
    if (["Post", "Comment"].includes(c.kind))
      add(hash(c.owner.split("#")[0]), c.id, c.state);
  }
  for (const c of community)
    if (c.kind === "Comment" && c.state === "published") {
      totals.replies++;
      const owner = byPost.get(JSON.parse(c.data).postId);
      if (owner && owner !== c.owner.split("#")[0])
        add(hash(owner), c.id, "reply");
    }
  for (const r of organizations)
    if (r.status !== "Closed") {
      add(r.id, r.id, r.status);
      for (const l of r.listings) add(r.id, l.id, l.status);
    }
  return {
    totals,
    digest: (user) => hash(JSON.stringify((changes.get(user) || []).sort())),
  };
}
// Avatar payloads are small metadata-free JPEGs, never external URLs or SVGs.
function validAvatar(value) {
  if (
    typeof value !== "string" ||
    value.length > 10000 ||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
    return false;
  const jpeg = Buffer.from(value.split(",")[1], "base64");
  if (
    jpeg.length < 16 ||
    jpeg[0] !== 255 ||
    jpeg[1] !== 216 ||
    jpeg.at(-2) !== 255 ||
    jpeg.at(-1) !== 217
  )
    return false;
  let sizeSeen = false;
  for (let offset = 2; offset + 4 <= jpeg.length;) {
    if (jpeg[offset] !== 255) return false;
    const tag = jpeg[offset + 1],
      size = jpeg.readUInt16BE(offset + 2);
    if (
      size < 2 ||
      offset + 2 + size > jpeg.length ||
      (tag >= 225 && tag <= 239) ||
      tag === 254
    )
      return false;
    if (tag === 192 || tag === 194) {
      if (
        size < 8 ||
        jpeg.readUInt16BE(offset + 5) !== 96 ||
        jpeg.readUInt16BE(offset + 7) !== 96
      )
        return false;
      sizeSeen = true;
    }
    if (tag === 218) return sizeSeen;
    offset += 2 + size;
  }
  return false;
}
exports.test = { endpoint, keys, authorization, summary, validAvatar };
exports.handler = async (event) => {
  const db = require("@aws-sdk/client-dynamodb");
  const { unmarshall, marshall } = require("@aws-sdk/util-dynamodb");
  const client = new db.DynamoDBClient({});
  const table = process.env.TABLE;
  const get = async (id) => {
    const r = await client.send(
      new db.GetItemCommand({
        TableName: table,
        Key: marshall({ id }),
        ConsistentRead: true,
      }),
    );
    return r.Item && unmarshall(r.Item);
  };
  const put = (item, extra = {}) =>
    client.send(
      new db.PutItemCommand({
        TableName: table,
        Item: marshall(item),
        ...extra,
      }),
    );
  const scan = async (name, fields) => {
    const items = [];
    let token;
    do {
      const r = await client.send(
        new db.ScanCommand({
          TableName: name,
          ExclusiveStartKey: token,
          ...(fields
            ? {
                ExpressionAttributeNames: Object.fromEntries(
                  fields.map((k, i) => ["#f" + i, k]),
                ),
                ProjectionExpression: fields.map((k, i) => "#f" + i).join(", "),
              }
            : {}),
        }),
      );
      token = r.LastEvaluatedKey;
      for (const item of r.Items) items.push(unmarshall(item));
    } while (token);
    return items;
  };
  async function signing() {
    let key = await get("keys");
    if (!key) {
      try {
        await put(keys(), { ConditionExpression: "attribute_not_exists(id)" });
      } catch (e) {
        if (e.name !== "ConditionalCheckFailedException") throw e;
      }
      key = await get("keys");
    }
    return key;
  }
  const reply = (statusCode, body) => ({
    statusCode,
    headers: {
      "cache-control": "no-store",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (event.source === "aws.events" && !event.requestContext) {
    const sources = {
      network: ["id", "owner", "type", "helper", "updated", "status"],
      rentals: ["id", "owner", "status", "bookings"],
      care: ["id", "helper", "expires", "tasks", "label", "version"],
      community: ["id", "kind", "owner", "state", "data"],
      organizations: ["id", "listings", "status"],
    };
    const data = {};
    for (const [s, fields] of Object.entries(sources))
      data[s] = await scan(process.env[s.toUpperCase()], fields);
    const { totals, digest } = summary(data, now());
    const subscriptions = (
      await scan(table, [
        "id",
        "endpoint",
        "user",
        "expires",
        "digest",
        "revision",
        "testedAt",
      ])
    ).filter(
      (s) =>
        s.id.startsWith("sub:") && s.expires > now() && endpoint(s.endpoint),
    );
    const key = await signing();
    let failures = 0;
    for (let i = 0; i < subscriptions.length; i += 6)
      await Promise.all(
        subscriptions.slice(i, i + 6).map(async (s) => {
          const next = digest(s.user);
          if (s.digest === next) return;
          const guard = {
            ConditionExpression: "revision = :r",
            ExpressionAttributeValues: marshall({ ":r": s.revision }),
          };
          try {
            if (s.digest) {
              const latest = await get(s.id);
              if (latest?.revision !== s.revision) return;
              const result = await fetch(s.endpoint, {
                method: "POST",
                redirect: "error",
                headers: {
                  Authorization: authorization(s.endpoint, key),
                  TTL: "900",
                  "Content-Length": "0",
                },
                signal: AbortSignal.timeout(4500),
              });
              if ([404, 410].includes(result.status))
                return await client.send(
                  new db.DeleteItemCommand({
                    TableName: table,
                    Key: marshall({ id: s.id }),
                    ...guard,
                  }),
                );
              if (!result.ok) {
                failures++;
                return;
              }
            }
            await put(
              { ...s, digest: next, revision: crypto.randomUUID() },
              guard,
            );
          } catch (e) {
            if (e.name !== "ConditionalCheckFailedException") failures++;
          }
        }),
      );
    await put({ id: "stats", totals, time: now() });
    return { totals, failures };
  }
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  if (!claims?.sub || claims.token_use !== "access") return reply(401, {});
  const {
    CognitoIdentityProviderClient,
    GetUserCommand,
  } = require("@aws-sdk/client-cognito-identity-provider");
  const auth = new CognitoIdentityProviderClient({});
  try {
    const user = await auth.send(
      new GetUserCommand({
        AccessToken: event.headers.authorization.split(" ")[1],
      }),
    );
    const attrs = Object.fromEntries(
      user.UserAttributes.map((a) => [a.Name, a.Value]),
    );
    if (attrs.sub !== claims.sub || attrs.email_verified !== "true")
      return reply(403, {});
  } catch {
    return reply(401, {});
  }
  const user = hash(claims.sub);
  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return reply(400, {});
  }
  if (!body || typeof body.action !== "string" || event.body.length > 16000)
    return reply(400, {});
  if (
    ["profilePhotoGet", "profilePhotoSave", "profilePhotoRemove"].includes(
      body.action,
    )
  ) {
    const id = "avatar:" + user;
    try {
      if (body.action === "profilePhotoGet") {
        const row = await get(id);
        return reply(200, { photo: validAvatar(row?.photo) ? row.photo : "" });
      }
      if (body.action === "profilePhotoSave") {
        if (!validAvatar(body.photo)) return reply(400, {});
        await put({ id, photo: body.photo });
      } else {
        await client.send(
          new db.DeleteItemCommand({ TableName: table, Key: marshall({ id }) }),
        );
      }
      return reply(200, {});
    } catch {
      return reply(503, {});
    }
  }
  if (body.action.startsWith("feedback")) {
    const feedback = require("./feedback.cjs");
    const groups = String(claims["cognito:groups"] || "").split(/[,\s"\[\]]+/);
    try {
      const [code, data] = await feedback(body, user, groups, {
        get,
        put,
        scan,
        table,
        now: now(),
        uuid: () => crypto.randomUUID(),
      });
      return reply(code, data);
    } catch (e) {
      return reply(
        e.name === "ConditionalCheckFailedException" ? 409 : 503,
        {},
      );
    }
  }
  if (body.action.startsWith("trust")) {
    const trust = require("./trust.cjs");
    const credentials = process.env.DIGILOCKER_SECRET
      ? async () => {
          const {
            SecretsManagerClient,
            GetSecretValueCommand,
          } = require("@aws-sdk/client-secrets-manager");
          const secret = await new SecretsManagerClient({}).send(
            new GetSecretValueCommand({
              SecretId: process.env.DIGILOCKER_SECRET,
            }),
          );
          const data = JSON.parse(secret.SecretString);
          if (!data.client_id || !data.client_secret) throw Error();
          return data;
        }
      : null;
    const batch = async (community, keys) => {
      const name = community ? process.env.COMMUNITY : table;
      const data = await client.send(
        new db.BatchGetItemCommand({
          RequestItems: {
            [name]: {
              Keys: keys.map((k) => marshall(k)),
              ConsistentRead: true,
              ...(community
                ? {
                    ProjectionExpression: "#id,#kind,#o,#s",
                    ExpressionAttributeNames: {
                      "#id": "id",
                      "#kind": "kind",
                      "#o": "owner",
                      "#s": "state",
                    },
                  }
                : {}),
            },
          },
        }),
      );
      return (data.Responses?.[name] || []).map((row) => unmarshall(row));
    };
    try {
      const [status, data] = await trust(body, user, {
        get,
        put,
        batch,
        hash,
        now: now(),
        credentials,
      });
      return reply(status, data);
    } catch (e) {
      return reply(
        e.name === "ConditionalCheckFailedException" ? 409 : 503,
        {},
      );
    }
  }
  if (typeof body?.action === "string" && body.action.startsWith("practice")) {
    const practice = require("./practice.cjs");
    async function remove(id, revision) {
      await client.send(
        new db.DeleteItemCommand({
          TableName: table,
          Key: marshall({ id }),
          ConditionExpression: "revision = :r",
          ExpressionAttributeValues: marshall({ ":r": revision }),
        }),
      );
    }
    try {
      return reply(
        ...(await practice(body, user, get, put, remove, () =>
          crypto.randomUUID(),
        )),
      );
    } catch (e) {
      return reply(
        e.name === "ConditionalCheckFailedException" ? 409 : 503,
        {},
      );
    }
  }
  if (typeof body?.action === "string" && body.action.startsWith("identity")) {
    const review = require("./identity.cjs");
    const groups = String(claims["cognito:groups"] || "").split(/[,\s"\[\]]+/);
    try {
      const response = await review(
        body,
        user,
        groups,
        get,
        put,
        now(),
        hash,
        () => crypto.randomBytes(16).toString("hex"),
      );
      return reply(response.status, response.data);
    } catch (e) {
      return reply(
        e.name === "ConditionalCheckFailedException" ? 409 : 503,
        {},
      );
    }
  }
  if (body?.action === "stats") {
    const stats = await get("stats");
    return reply(200, stats ? { time: stats.time, totals: stats.totals } : {});
  }
  if (body?.action === "key")
    return reply(200, { key: (await signing()).public });
  if (!endpoint(body?.endpoint)) return reply(400, {});
  const id = "sub:" + user;
  if (body.action === "subscribe") {
    const expires = now() + 90 * 86400;
    await put({
      id,
      user,
      endpoint: body.endpoint,
      revision: crypto.randomUUID(),
      expires,
    });
    return reply(200, { expires });
  }
  const current = await get(id);
  if (body.action === "testPush") {
    if (
      !current ||
      current.endpoint !== body.endpoint ||
      current.expires <= now()
    )
      return reply(403, {});
    if (current.testedAt > now() - 60) return reply(429, {});
    try {
      await put(
        { ...current, testedAt: now(), revision: crypto.randomUUID() },
        {
          ConditionExpression: "revision = :r",
          ExpressionAttributeValues: marshall({ ":r": current.revision }),
        },
      );
      const response = await fetch(current.endpoint, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: authorization(current.endpoint, await signing()),
          TTL: "60",
          "Content-Length": "0",
        },
        signal: AbortSignal.timeout(4500),
      });
      return response.ok ? reply(200, { accepted: true }) : reply(502, {});
    } catch {
      return reply(503, {});
    }
  }
  if (body.action === "status")
    return reply(200, {
      enabled: current?.endpoint === body.endpoint && current.expires > now(),
    });
  if (body.action === "unsubscribe") {
    if (current?.endpoint === body.endpoint)
      await client.send(
        new db.DeleteItemCommand({
          TableName: table,
          Key: marshall({ id }),
          ConditionExpression: "revision = :r",
          ExpressionAttributeValues: marshall({ ":r": current.revision }),
        }),
      );
    return reply(200, {});
  }
  return reply(400, {});
};

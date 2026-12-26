const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { summary, authorization, endpoint, keys, validAvatar } =
  require("./platform.cjs").test;
const url = "https://fcm.googleapis.com/fcm/send/test";
assert(endpoint(url));
for (const bad of [
  "http://localhost/test",
  url + "/../test",
  "https://fcm.googleapis.com.example.com/fcm/send/test",
  null,
])
  assert(!endpoint(bad));
const key = keys();
const [header, payload, sig] = authorization(url, key)
  .split(",")[0]
  .slice(8)
  .split(".");
assert.equal(
  JSON.parse(Buffer.from(payload, "base64url")).aud,
  new URL(url).origin,
);
assert(
  crypto.verify(
    "sha256",
    Buffer.from(header + "." + payload),
    { key: crypto.createPublicKey(key.secret), dsaEncoding: "ieee-p1363" },
    Buffer.from(sig, "base64url"),
  ),
);
const data = {
  network: [
    {
      type: "request",
      id: "r",
      owner: "alice",
      helper: "bob",
      status: "Completed",
      updated: 1,
    },
  ],
  care: [
    { id: "a", label: "a", expires: 20, tasks: [{ done: true }] },
    { id: "b", expires: 10, tasks: [{ done: true }] },
  ],
  rentals: [
    {
      id: "item",
      owner: "bob",
      bookings: [{ id: "b", state: "Returned", borrower: "alice" }],
    },
  ],
  community: [
    { id: "post", kind: "Post", state: "published", owner: "alice#x" },
    {
      id: "reply",
      kind: "Comment",
      state: "published",
      owner: "bob#x",
      data: JSON.stringify({ postId: "post" }),
    },
  ],
  organizations: [],
};
const first = summary(data, 10);
assert.deepEqual(first.totals, { help: 1, tasks: 1, replies: 1, returned: 1 });
data.community[1].state = "pending";
const second = summary(data, 10);
assert.equal(second.totals.replies, 0);
const hash = (u) => crypto.createHash("sha256").update(u).digest("hex");
for (const name of ["alice", "bob"])
  assert.notEqual(first.digest(hash(name)), second.digest(hash(name)));
assert.equal(first.digest(hash("third")), second.digest(hash("third")));
console.log("Push URL, signature, counts and member isolation passed");

assert(!validAvatar("https://example.org/face.jpg"));
assert(!validAvatar("data:image/svg+xml;base64,PHN2Zz4="));
assert(!validAvatar("data:image/jpeg;base64,AAAA"));

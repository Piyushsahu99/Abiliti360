import assert from "node:assert/strict";

import { chromium } from "playwright-core";
import { createServer } from "vite";
const url = "https://testonly.execute-api.us-east-1.amazonaws.com/caregivers";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4241, strictPort: true },
  define: {
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_CARE_API": JSON.stringify(url),
    "import.meta.env.VITE_RENTAL_API": JSON.stringify(
      url.replace("caregivers", "rentals"),
    ),
    "import.meta.env.VITE_ORG_API": JSON.stringify(
      url.replace("caregivers", "organizations"),
    ),
    "import.meta.env.VITE_COMMUNITY_API": JSON.stringify(
      "https://testonly.appsync-api.us-east-1.amazonaws.com/graphql",
    ),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
let complete = false,
  fail = false;
const errors = [];
async function actor(sub, width) {
  const p = await browser.newPage({ viewport: { width, height: 880 } });
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  const now = Math.floor(Date.now() / 1000);
  const token = (token_use) =>
    "e30." +
    Buffer.from(
      JSON.stringify({
        sub,
        username: sub,
        "cognito:username": sub,
        token_use,
        "cognito:groups": sub === "staff" ? ["Moderator"] : [],
        iat: now,
        exp: now + 600,
      }),
    ).toString("base64url") +
    ".test";
  await p.route("**/*", async (route) => {
    const r = route.request();
    if (r.url().startsWith(base)) return route.continue();

    if (r.url() === url)
      return route.fulfill({
        json: {
          today: "2026-12-18",
          boards: [
            {
              label: "abc",
              state: "Active",
              tasks: [
                {
                  key: "x",
                  title: "Plan transport",
                  due: "2026-12-18",
                  done: complete,
                },
              ],
            },
          ],
        },
      });
    if (r.url().endsWith("/rentals"))
      return route.fulfill({
        json: {
          items: [
            {
              title: "Walker",
              mine: false,
              bookings: [
                {
                  id: "b",
                  state: "Collected",
                  start: "2020-01-01",
                  end: "2020-01-02",
                },
              ],
            },
          ],
        },
      });
    if (r.url().endsWith("/organizations"))
      return route.fulfill({
        status: fail ? 503 : 200,
        json: {
          rows: [
            {
              mine: true,
              id: "o",
              name: "My NGO",
              status: "Approved",
              listings: [],
            },
            { mine: false, id: "other", name: "Other NGO", listings: [] },
          ],
        },
      });
    if (r.url().endsWith("/graphql")) {
      const { query, variables } = r.postDataJSON();
      const items =
        variables.kind === "Post"
          ? [
              {
                id: "p",
                kind: "Post",
                data: '{"title":"Accessible route?"}',
                state: "published",
              },
            ]
          : query.includes("shared(")
            ? ["p", "someone"].map((postId) => ({
                kind: "Comment",
                id: postId + "reply",
                state: "published",
                created: "2026-12-18",
                data: JSON.stringify({ postId }),
              }))
            : [];
      return route.fulfill({
        json: { data: { result: { items, nextToken: null } } },
      });
    }
    if (new URL(r.url()).hostname !== "cognito-idp.us-east-1.amazonaws.com") {
      errors.push("Unexpected remote request");
      return route.abort();
    }
    const op = r.headers()["x-amz-target"]?.split(".").pop();
    const json =
      op === "InitiateAuth"
        ? {
            AuthenticationResult: {
              AccessToken: token("access"),
              IdToken: token("id"),
              RefreshToken: "mock",
              ExpiresIn: 600,
            },
          }
        : {
            Username: sub,
            UserAttributes: [
              { Name: "email", Value: sub + "@example.invalid" },
              { Name: "email_verified", Value: "true" },
            ],
          };
    return route.fulfill({ json });
  });
  const field = (name, value) =>
    p.getByLabel(name, { exact: true }).fill(value);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const show = (name) => p.getByText(name, { exact: true }).first().waitFor();
  await p.goto(base + "account");
  await field("Email", sub + "@example.invalid");
  await field("Password", "Only-For-Tests!123");
  await click("Sign in");
  await p.getByRole("button", { name: "Sign out" }).waitFor();
  const check = async () => {
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.deepEqual(
      await p.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
  };
  return { p, field, click, show, check };
}
try {
  const { p, show, click, check } = await actor("reader", 320);
  await p.goto(base + "dashboard");
  await show("2 priority updates");
  await p.getByText("Review priority updates").click();
  await show("Plan transport");
  await show("Walker");
  await check();
  await p.getByLabel("Show updates").selectOption("All");
  await show("New reply to Accessible route?");
  assert.equal(await p.locator(".inbox article").count(), 5);
  await p
    .getByRole("article")
    .filter({ hasText: "Plan transport" })
    .getByText("Mark as read")
    .click();
  await show("Marked read.");
  await p.clock.install();
  await p.reload();
  await show("Mark as unread");
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.getByLabel("View notifications, 4 unread").waitFor();
  complete = true;
  fail = true;
  await p.clock.fastForward(121000);
  await p.getByText(/Could not load Organizations/).waitFor();
  await p.getByLabel("Show updates").selectOption("All");
  await p.getByText(/abc · Complete/).waitFor();
  await check();
  fail = false;
  await click("Refresh updates");
  await show("My NGO");
  await click("Mark other updates read");
  await p.getByLabel("View notifications, 0 unread").waitFor();
  assert(
    !(await p.evaluate(() =>
      JSON.stringify(localStorage).includes("Plan transport"),
    )),
  );
  await p.goto(base + "impact");
  await p.locator(".metrics").waitFor();
  assert.equal(
    await p.locator(".metrics a[href='/caregivers'] strong").textContent(),
    "1",
  );
  assert.equal(
    await p.locator(".metrics a[href='/volunteers'] strong").textContent(),
    "Unavailable",
  );
  await check();
  assert.deepEqual(errors, []);
  console.log(
    "Priority, community replies, task changes, read persistence, partial failure and axe checks passed",
  );
} finally {
  await browser.close();
  await server.close();
}

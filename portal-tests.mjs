import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const url =
  "https://testonly.execute-api.us-east-1.amazonaws.com/organizations";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4235, strictPort: true },
  define: {
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_ORG_API": JSON.stringify(url),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
let row = {};
let staffAllowed = true;
let failStaffList = false;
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
    // Opportunity Hub loads the public read-only trusted index. Mock only this
    // exact GET and assert that the request never carries member credentials.
    if (r.url() === "https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index") {
      assert.equal(r.method(), "GET");
      assert.equal(r.headers().authorization, undefined);
      assert.equal(r.headers().cookie, undefined);
      return route.fulfill({json:{}});
    }
    if (r.url() === url) {
      assert.equal(r.headers().authorization, "Bearer " + token("access"));
      const data = r.postDataJSON();
      if (data.action === "list") {
        const view = new URL(p.url()).pathname;
        assert.equal(data.scope, view === "/admin" ? "moderation" : view === "/organizations" ? "mine" : "published");
        if (data.scope === "published" && !data.cursor)
          return route.fulfill({ json: { rows: [], staff: false, cursor: "a".repeat(64) } });
      }
      if (sub === "staff" && failStaffList && data.action === "list")
        return route.fulfill({ status: 503, json: { error: "Test queue unavailable" } });
      const [next, json] = JSON.parse(
        execFileSync(
          "python",
          [
            "-B",
            "-c",
            `
import json, sys
from test_network import Table
from organizations import transact, datetime, IST
table=Table()
table.rows,user,data,staff=json.load(sys.stdin)
response=transact(table,data,user,staff,datetime.now(IST))
print(json.dumps([table.rows,response]))
`,
          ],
          {
            cwd: "backend",
            input: JSON.stringify([row, sub, data, sub === "staff" && staffAllowed]),
            encoding: "utf8",
          },
        ),
      );
      row = next;
      return route.fulfill({ json });
    }
    if (new URL(r.url()).hostname !== "cognito-idp.us-east-1.amazonaws.com") {
      errors.push("Unexpected remote request: " + new URL(r.url()).origin + new URL(r.url()).pathname);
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
  if (sub === "author") {
    await p.goto(base + "organizations");
    await p.getByRole("link", { name: "Sign in", exact: true }).click();
    await p.getByText("After sign-in, you’ll return to the organization portal.").waitFor();
  } else await p.goto(base + "account");
  await field("Email", sub + "@example.invalid");
  await field("Password", "Only-For-Tests!123");
  await click("Sign in");
  if (sub === "author") await p.waitForURL(base + "organizations");
  else {
    await p.waitForURL(base);
    await p.goto(base + (sub === "staff" ? "admin" : "organizations"));
  }
  await p.getByRole("button", { name: "Refresh", exact: true }).waitFor();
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
  const a = await actor("author", 320),
    m = await actor("staff", 1280),
    r = await actor("reader", 390);
  await a.field("Organization name", "Campus club");
  await a.field("City", "Kanpur");
  await a.field("Official website", "https://campus.example");
  await a.p.getByRole("checkbox").check();
  await a.check();
  await a.click("Request approval");
  await a.show("Campus club");
  await a.show("Under review. Use Refresh to check again without submitting twice.");
  await m.click("Refresh");
  await m.show("Moderation overview");
  await m.show("Approve organization");
  await m.p.getByRole("link", { name: "Verify members and review feedback" }).waitFor();
  failStaffList = true;
  await m.click("Refresh");
  await m.show("Test queue unavailable");
  assert.equal(await m.p.getByText("Campus club", { exact: true }).count(), 0);
  assert.equal(await m.p.getByRole("button", { name: "Approve organization" }).count(), 0);
  assert.equal(await m.p.getByRole("link", { name: "Verify members and review feedback" }).count(), 0);
  failStaffList = false;
  staffAllowed = false;
  await m.click("Refresh");
  await m.show("Staff access required. Your account cannot review submissions.");
  assert.equal(await m.p.getByText("Campus club", { exact: true }).count(), 0);
  staffAllowed = true;
  await m.click("Refresh");
  await m.click("Approve organization");
  await m.show("No entries in this view");
  await a.click("Refresh");
  await a.field("Opportunity title", "Accessible skills day");
  assert.equal(await a.p.getByRole("link", { name: "Manage surplus equipment" }).getAttribute("href"), "/equipment?view=mine");
  await a.field("Application link", "https://campus.example/workshop");
  await a.field(
    "Deadline (IST)",
    new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
  );
  await a.field("Details and accessibility", "Step-free training room");
  await a.click("Send listing for review");
  await a.show("Accessible skills day");
  await m.click("Refresh");
  await m.show("Publish listing");
  await m.check();
  await m.click("Publish listing");
  await m.show("No entries in this view");
  await r.p.goto(base + "opportunities");
  await r.show("Accessible skills day");
  await r.p.getByText("Report listing", { exact: true }).click();
  await r.check();
  await r.click("Send report");
  await r.show("Report submitted.");
  await m.click("Refresh");
  await m.click("Reports (1)");
  await m.click("Hide listing");
  await m.show("Reports (0)");
  await r.p.reload();
  await r.show("Refresh member listings");
  await r.p.getByRole("button", { name: "Refresh member listings" }).click();
  await r.p
    .locator("button:enabled")
    .filter({ hasText: "Refresh member listings" })
    .waitFor();
  assert.equal(await r.p.getByText("Accessible skills day").count(), 0);
  await r.p.goto(base + "admin");
  await r.show(
    "Staff access required. Your account cannot review submissions.",
  );
  assert.deepEqual(errors, []);
  console.log("Portal and reports passed with three simulated accounts");
} finally {
  await browser.close();
  await server.close();
}


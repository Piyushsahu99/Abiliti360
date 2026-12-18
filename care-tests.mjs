import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const url = "https://testonly.execute-api.us-east-1.amazonaws.com/caregivers";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4238, strictPort: true },
  define: {
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_CARE_API": JSON.stringify(url),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
let row = {};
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
    if (r.url() === url) {
      assert.equal(r.headers().authorization, "Bearer " + token("access"));
      const data = r.postDataJSON();
      const [next, json] = JSON.parse(
        execFileSync(
          "python",
          [
            "-B",
            "-c",
            `
import json, sys
from test_network import Table
from caregivers import transact, datetime, IST
table=Table()
table.rows,user,data=json.load(sys.stdin)
response=transact(table,data,user,datetime.now(IST))
print(json.dumps([table.rows,response]))
`,
          ],
          {
            cwd: "backend",
            input: JSON.stringify([row, sub, data]),
            encoding: "utf8",
          },
        ),
      );
      row = next;
      return route.fulfill({ json });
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
  await p.goto(base + "caregivers");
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
  const a = await actor("owner", 320),
    b = await actor("helper", 1280);
  await a.check();
  await a.click("Create invite");
  const code = await a.p.locator("code").innerText();
  await b.field("Invite code", code);
  await b.click("Join board");
  const answer = await b.p.locator("code").innerText();
  await a.click("Refresh");
  await a.field("Return code", answer);
  await a.click("Start sharing");
  await a.click("Add task");
  await a.p.getByRole("checkbox", { name: "Check in" }).waitFor();
  await a.check();
  const save = a.p.getByRole("link", { name: "Save to calendar · Check in" });
  const file = decodeURIComponent(await save.getAttribute("href"));
  assert(file.includes("SUMMARY:Check in"));
  assert(file.includes("TRIGGER:PT9H"));
  assert(!file.includes(code) && !file.includes(answer));
  const [download] = await Promise.all([
    a.p.waitForEvent("download"),
    save.click(),
  ]);
  assert(download.suggestedFilename().endsWith(".ics"));
  assert.equal(await download.failure(), null);
  await b.click("Refresh");
  await b.p.getByRole("checkbox", { name: "Check in" }).click();
  await b.show("1 of 1 complete");
  assert(await b.p.getByRole("checkbox", { name: "Check in" }).isChecked());
  await b.check();
  await a.click("Refresh");
  await a.show("1 of 1 complete");
  assert.equal(await save.count(), 0);
  await b.click("Stop sharing");
  await b.click("Confirm and clear");
  await b.show("Sharing stopped and board cleared.");
  await a.click("Refresh");
  await a.show("Create invite");
  assert.deepEqual(errors, []);
  console.log(
    "Two simulated accounts paired, updated a task and disconnected.",
  );
} finally {
  await browser.close();
  await server.close();
}

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { safeContinue } from "./src/auth/continueTo.ts";
assert.equal(safeContinue("/organizations?next=https://example.invalid"), "/organizations");
assert.equal(safeContinue("/organizations/../admin"), "/");
assert.equal(safeContinue("/assistance?topic=Exam+scribe&city=Kanpur&secret=ignored"), "/assistance?topic=Exam+scribe&city=Kanpur");
for (const unsafe of ["https://example.invalid", "//example.invalid", "/staff", "/account", "/assistance/../staff"]) assert.equal(safeContinue(unsafe), "/");
const url = "https://testonly.execute-api.us-east-1.amazonaws.com/network";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4233, strictPort: true },
  define: {
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_NETWORK_API": JSON.stringify(url),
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
from network import transact, datetime, IST
table=Table()
table.rows,user,data=json.load(sys.stdin)
response=transact(table,data,user,user=="staff",datetime.now(IST))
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
  if (sub === "member") {
    await p.goto(base + "assistance?city=Kanpur");
    await p.getByRole("article").filter({has: p.getByRole("heading", {name: "Exam scribe support"})}).getByRole("link", {name: "Sign in to get started"}).click();
    await p.getByText("Sign in to continue where you left off. Your selected support request will open next.").waitFor();
  } else await p.goto(base + "account");
  await field("Email", sub + "@example.invalid");
  await field("Password", "Only-For-Tests!123");
  await click("Sign in");
  if (sub === "member") {
    await p.waitForURL(base + "assistance?topic=Exam+scribe&city=Kanpur");
    await p.getByRole("button", {name:"Send request", exact:true}).waitFor();
    await p.waitForFunction(() => document.querySelector('input[name="city"]')?.value === "Kanpur");
    assert.equal(await p.getByLabel("City", {exact:true}).inputValue(), "Kanpur");
  } else {
    await p.waitForURL(base);
    await p.goto(base + "volunteers");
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
  const v = await actor("vol", 390);
  await v.click("Become a volunteer");
  await v.field("Public alias", "Mira");
  await v.field("City", "Kanpur");
  await v.p.getByLabel("Support category").selectOption("Exam scribe");
  await v.p.getByRole("checkbox").check();
  await v.check();
  await v.click("Submit for review");
  await v.show("In review");
  const m = await actor("staff", 1240);
  await m.click("Review queue (1)");
  await m.click("Approve volunteer");
  await m.show("Volunteer approved.");
  const r = await actor("member", 320);
  assert.equal(await r.p.getByLabel("Support category").inputValue(), "Exam scribe");
  await r.field("City", "kanpur");
  await r.p.getByLabel("Task type").selectOption("Written exam");
  await r.p.getByLabel("Preferred language").selectOption("Hindi");
  await r.p.getByLabel("Expected duration").selectOption("2-4 hours");
  await r.p.getByRole("checkbox").check();
  await r.click("Send request");
  await r.show("Open");
  await r.click("Change schedule");
  await r.p.getByLabel("New time slot (IST)").selectOption("Afternoon");
  await r.click("Save schedule");
  await r.show("Request schedule updated.");
  await v.click("Refresh");
  await v.click("Matches");
  await v.show("Written exam");
  await v.show("Hindi");
  await v.click("Accept request");
  await v.field("Message", "Meet at the library");
  await v.click("Send message");
  await v.show("Message sent.");
  await v.check();
  await r.click("Refresh");
  await r.p.getByText(/Meet at the library/).waitFor();
  await r.check();
  await v.click("Release assignment");
  await v.click("Confirm release");
  await v.show("Assignment released. The request is open for matching again.");
  await r.click("Refresh");
  await r.show("Open");
  assert.equal(await r.p.getByText(/Meet at the library/).count(), 0);
  await v.click("Accept request");
  await v.click("Mark help provided");
  await v.show("Awaiting confirmation");
  await r.click("Refresh");
  await r.click("Confirm completion");
  await r.p.locator("select[name=rating]").selectOption("5");
  await r.click("Submit rating");
  await r.show("Thank you for rating this volunteer.");
  await v.click("Refresh");
  await v.click("History");
  await v.show("Completed");
  await r.click("History");
  await r.click("Report safety concern");
  await r.p.getByLabel("Safety concern").selectOption("Pressure for payment");
  await r.click("Send safety report");
  await r.show("Safety report sent to moderation.");
  await r.show("Pressure for payment");
  await m.click("Refresh");
  await m.click("Safety reports");
  await m.show("Pressure for payment");
  await m.click("Restrict new volunteer matching");
  await m.click("Confirm restriction");
  await m.show("Volunteer matching restricted.");
  await m.click("Mark report reviewed");
  await m.show("Safety report marked reviewed.");
  await r.click("Refresh");
  await r.show("Reviewed");
  await v.click("Refresh");
  await v.click("Registration");
  await v.show("Restricted");
  await v.p.goto(base + "notifications");
  await v.click("Mark assistance updates read");
  await v.show("Updates marked as read.");
  assert.deepEqual(errors, []);
  console.log("Volunteer flow passed");
} finally {
  await browser.close();
  await server.close();
}


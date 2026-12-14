import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const url = "https://testonly.execute-api.us-east-1.amazonaws.com/rentals";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4231, strictPort: true },
  define: {
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_RENTAL_API": JSON.stringify(url),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
let row = null;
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
from test_rentals import Table
from rentals import transact, datetime, IST
table=Table()
table.item,user,data=json.load(sys.stdin)
response=transact(table,data,user,user=="staff",datetime.now(IST).date())
print(json.dumps([table.item,response]))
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
  await p.goto(base + "equipment");
  await show("Member marketplace");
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
  const owner = await actor("owner", 320);
  await owner.click("List equipment");
  await owner.field("Listing title", "Folding wheelchair");
  await owner.field("City", "Kanpur");
  await owner.field("Neighbourhood", "Civil Lines");
  await owner.field("Daily price in ₹ (0 for free)", "35");
  await owner.check();
  await owner.click("Submit listing");
  await owner.show("In review");
  const staff = await actor("staff", 1250);
  await staff.click("Review queue");
  await staff.click("Publish");
  await staff.show("Listing published.");
  const borrower = await actor("borrower", 390);
  await borrower.show("Folding wheelchair");
  assert.equal(
    await borrower.p.getByRole("button", { name: "Review queue" }).count(),
    0,
  );
  await borrower.check();
  if (process.env.CAPTURE)
    await borrower.p.screenshot({
      path: "../rental-mobile.png",
      fullPage: true,
    });
  await borrower.click("Request dates");
  await borrower.show("1 day · Total ₹35");
  await borrower.click("Send request");
  await borrower.show("Pending");
  await owner.click("Refresh");
  await owner.click("Approve");
  await owner.field("Public pickup point and time", "Library gate at noon");
  await owner.click("Confirm approval");
  await owner.show("Approved");
  await owner.check();
  await borrower.click("Refresh");
  await borrower.show("Pickup · Library gate at noon");
  await owner.click("Mark collected");
  await owner.show("Collected");
  await borrower.click("Refresh");
  await borrower.click("Request return");
  await borrower.show("Return requested");
  await owner.click("Refresh");
  await owner.click("Confirm return");
  await owner.show("Returned");
  await borrower.p.reload();
  await borrower.click("My requests");
  await borrower.show("Returned");
  assert.equal(await borrower.p.getByText(/Library gate/).count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Three simulated accounts passed the full rental flow and three accessibility scans.",
  );
} finally {
  await browser.close();
  await server.close();
}

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const url = "https://testonly.execute-api.us-east-1.amazonaws.com/discovery";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4234, strictPort: true },
  define: {
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_DISCOVERY_API": JSON.stringify(url),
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
    if (r.url().startsWith("https://www.openstreetmap.org/export/embed.html?")) return route.fulfill({contentType:"text/html",body:"<html><title>Simulated map</title><body>Test map frame</body></html>"});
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
from discovery import transact, datetime, IST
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
  await p.goto(base + "account");
  await field("Email", sub + "@example.invalid");
  await field("Password", "Only-For-Tests!123");
  await click("Sign in");
  await p.waitForURL(base);
  await p.goto(base + "events");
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
    m = await actor("staff", 1250),
    r = await actor("member", 390);
  for (const map of [false, true]) {
    if (map) for (const u of [a, m, r]) await u.p.goto(base + "map");
    const date = new Date(Date.now() + (map ? -1 : 1) * 86400000 + 19800000)
      .toISOString()
      .slice(0, 10);
    await a.click(map ? "Report a venue" : "Share an event");
    if (!map) {
      await a.field("Event name", "Learn together");
      await a.field("Organising group", "Campus club");
      await a.field("Start time (IST)", "12:00");
    }
    await a.field("City", "Kanpur");
    await a.field("Locality", "Central");
    await a.field("Venue", "Campus library");
    await a.field(map ? "Visit date" : "Event date", date);
    if (map) {
      await a.p.getByRole("combobox", {name:"Venue type",exact:true}).selectOption("Education");
      await a.field("Venue latitude", "26.512345");
      await a.field("Venue longitude", "80.234567");
      await a.p.getByLabel("I confirm the coordinates identify a public venue, not a person\u0027s location.").check();
    }
    await a.p
      .getByRole("combobox", { name: "Ramp", exact: true })
      .selectOption("Yes");
    await a.p.locator("textarea").fill("Use east gate");
    await a.check();
    await a.click("Submit for review");
    await a.show("Pending");
    await m.click("Refresh");
    await m.click("Review (1)");
    await m.check();
    await m.click("Approve");
    await m.show("Published to members.");
    await r.click("Refresh");
    await r.show("Use east gate");
    if (map) {
      await r.p.getByLabel("Choose public venue pin").waitFor();
      await r.click("Load interactive map");
      const frame = r.p.locator('iframe[title="OpenStreetMap of Campus library"]');
      await frame.waitFor();
      assert.equal(new URL(await frame.getAttribute("src")).searchParams.get("marker"), "26.5123,80.2346");
      await r.click("Hide interactive map");
      await r.p.context().grantPermissions(["geolocation"]);
      await r.p.context().setGeolocation({latitude:26.5,longitude:80.2});
      await r.click("Use my location to sort");
      await r.show("Distance sorting is on. Your location stays in this page.");
      await r.p.getByText(/km straight-line distance/).waitFor();
      await r.click("Clear location");
      await r.show("Location cleared.");
      assert.equal(await r.p.getByText(/km straight-line distance/).count(),0);
      await r.field("City or town","Kanpur");
      await r.show("ALIMCO registered office");
      assert.match(await r.p.getByRole("link",{name:"Official source",exact:true}).getAttribute("href"), /alimco\.in/);
      await r.field("Public destination (optional)","Railway station");
      const href = await r.p.getByRole("link",{name:"Open directions",exact:true}).getAttribute("href");
      assert.equal(new URL(href).searchParams.get("destination"),"Railway station, Kanpur, India");
      await r.p.getByRole("combobox",{name:"Venue type",exact:true}).selectOption("Public toilet");
      await r.show("No matching listings");
      await r.p.getByRole("combobox",{name:"Venue type",exact:true}).selectOption("Education");
      await r.show("Use east gate");
    }
    await r.check();
    await r.p
      .getByRole("combobox", { name: "Venue access", exact: true })
      .selectOption("Lift");
    await r.show("No matching listings");
    await r.p
      .getByRole("combobox", { name: "Venue access", exact: true })
      .selectOption("Ramp");
    await r.show("Use east gate");
    await a.click("Refresh");
    await a.show("Published");
    await a.click("Remove");
    await a.click("Confirm removal");
    await a.show("Listing removed.");
  }
  assert.deepEqual(errors, []);
  console.log("Both discovery flows passed, six accessibility scans");
} finally {
  await browser.close();
  await server.close();
}

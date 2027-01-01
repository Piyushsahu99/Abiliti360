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
let row = null,
  locations = {};
const errors = [];
async function actor(sub, width) {
  const p = await browser.newPage({ viewport: { width, height: 880 } });
  p.setDefaultTimeout(8000);
  if (sub === "borrower") await p.addInitScript(() => {
    window.SpeechRecognition = class {
      start() { window.currentEquipmentMic = this; }
      abort() { this.cancelled = true; }
    };
  });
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
    if (r.resourceType() === "image" && !r.url().startsWith(base))
      return route.abort();
    if (r.url().startsWith(base)) return route.continue();
    if (r.url() === url) {
      assert.equal(r.headers().authorization, "Bearer " + token("access"));
      const data = r.postDataJSON();
      const [next, updatedLocations, json] = JSON.parse(
        execFileSync(
          "python",
          [
            "-B",
            "-c",
            `
import json, sys
from test_rentals import Table, LocationTable
from rentals import transact, tracking, TRACK_ACTIONS, datetime, IST
table=Table()
store=LocationTable()
table.item,store.rows,user,data=json.load(sys.stdin)
response=tracking(table,store,data,user,int(datetime.now().timestamp())) if data["action"] in TRACK_ACTIONS else transact(table,data,user,user=="staff",datetime.now(IST).date(),lambda owner: owner in ("owner","staff"))
print(json.dumps([table.item,store.rows,response]))
`,
          ],
          {
            cwd: "backend",
            input: JSON.stringify([row, locations, sub, data]),
            encoding: "utf8",
          },
        ),
      );
      row = next;
      locations = updatedLocations;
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
  if (sub === "owner") {
    await p.goto(base + "equipment?view=mine");
    await p.getByRole("button", {name:"Try fictional examples"}).waitFor();
    assert.equal(await p.locator(".marketIntro").count(), 0);
    await p.getByRole("link", {name:"Sign in for real listings"}).click();
    await show("After sign-in, you’ll return to equipment.");
  } else await p.goto(base + "account");
  await field("Email", sub + "@example.invalid");
  await field("Password", "Only-For-Tests!123");
  await click("Sign in");
  if (sub === "owner") {
    await p.waitForURL(base + "equipment?view=mine");
    await show("Your inventory");
  } else {
    await p.waitForURL(base);
    await p.goto(base + "equipment");
  }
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
  const guest = await browser.newPage({viewport:{width:360,height:800}});
  guest.setDefaultTimeout(12000);
  await guest.route("**/*", route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  await guest.goto(base + "equipment");
  await guest.getByText("Try fictional examples").click();
  await guest.locator(".marketIntro").waitFor();
  assert.equal(await guest.locator("h1").count(), 1);
  await guest.goto(base + "equipment?item=K1");
  await guest.locator("h3.demo-focus:focus").waitFor();
  assert.match(await guest.locator("h3:focus").innerText(), /Folding wheelchair/);
  await guest.close();
  const owner = await actor("owner", 320);
  await owner.click("List equipment");
  await owner.field("Listing title", "Folding wheelchair");
  await owner.field("City", "Kanpur");
  await owner.field("Neighbourhood", "Civil Lines");
  await owner.field("Daily price in ₹ (0 for free)", "35");
  const category = owner.p.locator('select[name="shape"]');
  const condition = owner.p.locator('select[name="condition"]');
  await condition.selectOption("Used");
  await category.selectOption("scooter");
  assert.equal(await condition.inputValue(),"Used");
  await category.selectOption("knee");
  assert.equal(await condition.inputValue(),"");
  await category.selectOption("chair");
  assert.equal(await condition.inputValue(),"Used");
  await condition.selectOption("Good");
  const available = await owner.p.getByLabel("Available from").inputValue();
  await owner.field("Available until", new Date(Date.parse(available) + 14*86400000).toISOString().slice(0,10));
  await owner.check();
  await owner.click("Submit listing");
  assert.equal(row, null);
  await owner.p.getByLabel(/I have this real item/).check();
  await owner.click("Submit listing");
  await owner.show("In review");
  const staff = await actor("staff", 1250);
  await staff.click("Review queue");
  await staff.click("Publish");
  await staff.show("Listing published.");
  const borrower = await actor("borrower", 390);
  await borrower.show("Folding wheelchair");
  const keyButton = async name => {
    const button = borrower.p.getByRole("button", {name, exact:true});
    await button.focus();
    await borrower.p.keyboard.press("Enter");
  };
  const focused = async selector => borrower.p.waitForSelector(selector + ":focus", {state:"attached"});
  await keyButton("Simple view");
  assert.equal(await borrower.p.getByRole("group", { name: "Quick categories" }).count(), 0);
  await borrower.check();
  await keyButton("Search by voice");
  await borrower.p.evaluate(() => window.currentEquipmentMic.onresult({results:[[{transcript:"मुझे कानपुर में व्हीलचेयर चाहिए।"}]]}));
  await focused("#rent-search");
  assert.equal(await borrower.p.locator("#rent-search").inputValue(), "कानपुर व्हीलचेयर");
  await borrower.show("Folding wheelchair");
  await keyButton("Search by voice");
  await borrower.p.keyboard.press("Escape");
  await borrower.p.evaluate(() => window.currentEquipmentMic.onresult({results:[[{transcript:"ignore this"}]]}));
  assert.equal(await borrower.p.locator("#rent-search").inputValue(), "कानपुर व्हीलचेयर");
  await keyButton("Search by voice");
  await borrower.p.evaluate(() => window.currentEquipmentMic.onerror({error:"not-allowed"}));
  await borrower.show("Microphone access denied. Type your search instead.");
  await borrower.p.locator("#rent-search").fill("");
  await keyButton("Simple view");
  await keyButton("Search by name or city");
  await focused("#rent-search");
  await borrower.p.getByLabel("Orthopaedic and mobility aids only").check();
  await borrower.p.getByLabel("Rental duration").selectOption("7");
  await borrower.show("7 days · ₹245");
  await borrower.field("Maximum total (₹)", "200");
  assert.equal(await borrower.p.getByText("Folding wheelchair", {exact:true}).count(),0);
  await borrower.field("Maximum total (₹)", "245");
  await borrower.p.getByLabel("Filter by neighbourhood").selectOption("Civil Lines, Kanpur");
  await keyButton("Show matching listings");
  await focused('[aria-describedby="rent-status"]');
  await borrower.p.keyboard.press("Tab");
  await focused('button[id^="rent-request-"]');
  const described = await borrower.p.locator("button:focus").evaluate(button =>
    button.getAttribute("aria-describedby").split(" ").map(id => document.getElementById(id).textContent.trim()));
  assert.deepEqual(described, ["Folding wheelchair","Civil Lines, Kanpur","7 days · ₹245"]);
  await borrower.p.keyboard.press("Enter");
  await focused('[aria-labelledby="rental-form-title"]');
  await borrower.show("7 days · Total ₹245");
  await borrower.p.getByText("Check available dates", {exact:true}).click();
  const starts = borrower.p.locator(".rental-days button");
  assert.equal(await starts.count(), 7);
  await keyButton("Next week");
  assert.equal(await starts.last().isDisabled(), true);
  await keyButton("Previous week");
  await starts.nth(1).focus();
  await borrower.p.keyboard.press("Enter");
  const shifted = n => new Date(Date.parse(available) + n * 86400000).toISOString().slice(0,10);
  assert.equal(await borrower.p.locator('input[name="start"]').inputValue(), shifted(1));
  assert.equal(await borrower.p.locator('input[name="end"]').inputValue(), shifted(7));
  await borrower.check();
  await keyButton("Cancel");
  await focused('button[id^="rent-request-"]');
  const mapLink = borrower.p.getByRole("link", {name:/Search neighbourhood/});
  assert.equal(new URL(await mapLink.getAttribute("href")).searchParams.get("query"),"Civil Lines, Kanpur, India");
  assert.equal(await borrower.p.locator("iframe").count(),0);
  await borrower.p.route("https://www.openstreetmap.org/**", route=>route.fulfill({contentType:"text/html",body:"Map test"}));
  await borrower.click("Load city map");
  await borrower.p.locator('iframe[title="City overview"]').waitFor();
  await borrower.click("Hide city map");
  await borrower.p.getByLabel("Rental duration").selectOption("1");
  const search = borrower.p.getByRole("searchbox");
  await borrower.p.getByLabel("Only items listed by organizations").check();
  assert.equal(await borrower.p.getByText("Folding wheelchair", { exact: true }).count(), 0);
  await borrower.p.getByLabel("Only items listed by organizations").uncheck();
  await search.fill("कानपुर व्हीलचेयर");
  await borrower.show("Folding wheelchair");
  await search.fill("wheel chair, Lucknow");
  assert.equal(
    await borrower.p.getByText("Folding wheelchair", { exact: true }).count(),
    0,
  );
  await search.fill("Kanpur wheel chair");
  await borrower.show("Folding wheelchair");
  await borrower.p.getByText("More filters", { exact: true }).click();
  await borrower.p.getByLabel("Sort listings").selectOption("price");
  await borrower.click("Reset filters");
  assert.equal(await search.inputValue(), "");
  await borrower.p.getByText(/Owner confirmed/).waitFor();
  await borrower.p.getByLabel(/Donated equipment only/).click();
  await borrower.p.getByText(/No donated equipment matches/).waitFor();
  assert(await borrower.p.getByLabel(/Donated equipment only/).isChecked());
  await borrower.p.getByLabel(/Donated equipment only/).click();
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
  await focused('[aria-describedby="rent-status"]');
  await borrower.p.goto(base + "equipment?view=requests#rent-booking-" + row.bookings[0].id);
  await focused(".rental-ticket");
  await owner.click("Refresh");
  await owner.p.locator(".owner-inventory div").filter({hasText:"Pending requests"}).locator("dd", {hasText: /^1$/}).waitFor();
  await owner.click("Approve");
  await owner.field("Public pickup point and time", "Library gate at noon");
  await owner.click("Confirm approval");
  await owner.show("Approved");
  await owner.check();
  await borrower.click("Refresh");
  await borrower.show("Pickup · Library gate at noon");
  await owner.click("Mark collected");
  assert.equal(row.bookings[0].state, "Approved");
  await owner.p.getByLabel(/I checked the item works/).check();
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
  await borrower.click("Browse");
  await borrower.click("Request dates");
  await borrower.click("Send request");
  await borrower.show("Pending");
  await owner.click("Refresh");
  await owner.click("Approve");
  await owner.field("Public pickup point and time", "Library gate at noon");
  await owner.p.locator('select[name="handoff"]').selectOption("delivery");
  await owner.click("Confirm approval");
  await owner.show("Approved");
  // Simulate an overdue handover still in transit during a later booking.
  const prior = row.bookings[0];
  Object.assign(prior, { state: "Approved", handoff: "delivery", deliveryStatus: "Dispatched" });
  await owner.click("Refresh");
  await owner.show("This item is still out. Confirm its return before the next handover.");
  assert.equal(await owner.p.getByRole("button", {name:"Mark dispatched"}).count(), 0);
  await owner.p.getByText("Did this rental come back without a receipt?").click();
  await owner.click("Record physical return");
  assert.equal(row.bookings[0].state, "Approved");
  await owner.p.getByLabel(/I have the item back/).check();
  await owner.click("Record physical return");
  await owner.show("Physical return recorded. Delivery tracking has ended.");
  assert.equal(row.bookings[0].state, "Returned");
  await owner.click("Refresh");
  await owner.p.getByLabel(/I checked the item works/).check();
  await owner.click("Mark dispatched");
  const ownerShare = owner.p.getByRole("button", {
    name: "Share delivery location",
    exact: true,
  });
  assert.equal(await ownerShare.isEnabled(), false);
  await owner.p.context().grantPermissions(["geolocation"]);
  await owner.p
    .context()
    .setGeolocation({ latitude: 26.45123, longitude: 80.33123, accuracy: 20 });
  await owner.p.getByLabel(/I am delivering this item/).check();
  await ownerShare.click();
  await owner.p.getByText(/Sharing approximate location while/).waitFor();
  await borrower.click("Refresh");
  await borrower.show("In transit. Confirm only after you receive and check the item.");
  await borrower.click("Check owner location");
  await borrower.p
    .getByText(/Approximate coordinates: 26.451, 80.331/)
    .waitFor();
  await borrower.check();
  // A hidden recipient must not retain a location or resume polling automatically.
  await borrower.p.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await borrower.p.getByRole("button", { name: "Check owner location" }).waitFor();
  assert.equal(await borrower.p.getByText(/Approximate coordinates:/).count(), 0);
  await borrower.p.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  assert.equal(await borrower.p.getByText(/Approximate coordinates:/).count(), 0);
  await borrower.click("Check owner location");
  await borrower.p.getByText(/Approximate coordinates: 26.451, 80.331/).waitFor();
  await owner.click("Stop location sharing");
  await owner.show("Location sharing stopped.");
  await borrower.click("Stop checking location");
  await borrower.click("Check owner location");
  await borrower.show("No recent location shared by the owner.");
  await borrower.click("Confirm delivery received");
  await borrower.show("Collected");
  assert.equal(
    await borrower.p
      .getByRole("button", { name: "Check owner location" })
      .count(),
    0,
  );
  row = null;
  await owner.p.goto(base + "donate");
  await owner.click("Offer equipment");
  await owner.field("Item name", "Folding chair");
  await owner.field("City", "Kanpur");
  await owner.field("Neighbourhood", "Civil Lines");
  await owner.p.locator("input[type=file]").setInputFiles("public/campus.webp");
  await owner.show("Photo ready");
  await owner.p.getByLabel(/I have permission/).check();
  await owner.check();
  await owner.click("Submit donation");
  await owner.show("Folding chair · Submitted");
  assert(row.photo.startsWith("data:image/jpeg"));
  await staff.p.goto(base + "donate");
  await staff.field(
    "Public pickup point, date and time (IST)",
    "Library gate on Friday at noon",
  );
  await staff.click("Propose pickup");
  await staff.show("Folding chair · Proposed");
  await owner.p.goto(base + "notifications?priority");
  await owner.show("Second Life · Review pickup proposal");
  await owner.p.getByRole("link", { name: "Open Second Life" }).click();
  await owner.p.locator(".eqOffer:focus").waitFor();
  await owner.click("Confirm pickup");
  await owner.show("Folding chair · Confirmed");
  await staff.click("Refresh status");
  await staff.click("Mark received");
  await staff.field("Lending neighbourhood", "Town Hall");
  await staff.p.getByLabel(/Inspection, cleaning/).check();
  await staff.click("Release for free lending");
  await staff.show(
    "Released for free lending. Manage bookings under My listings.",
  );
  await borrower.p.goto(base + "donate");
  await borrower.p
    .getByRole("link", { name: "Find donated equipment" })
    .click();
  await borrower.show("Donated · Free");
  assert(await borrower.p.getByLabel(/Donated equipment only/).isChecked());
  assert.equal(row.rate, 0);
  assert.equal(
    await borrower.p.getByText(/Library gate|Civil Lines/).count(),
    0,
  );
  await owner.click("Refresh status");
  await owner.show("Folding chair · Released free");
  row = null;
  await owner.p.goto(base + "marketplace");
  await owner.p.getByRole("heading", { level: 1, name: "Shop Marketplace", exact: true }).waitFor();
  await owner.p.getByText("How to list as a shop").click();
  await owner.p.getByText(/Published products link to the seller/).waitFor();
  await owner.click("List a product");
  await owner.field("Item name", "Test mobility aid");
  await owner.field("Brand", "Test brand");
  await owner.field("Official product URL", "https://example.org/mobility");
  await owner.p.getByLabel(/I have permission/).check();
  await owner.check();
  await owner.click("Submit product");
  await owner.show("Test mobility aid · Submitted");
  await staff.p.goto(base + "marketplace");
  await staff.field(
    "Approved affiliate URL (optional, same seller domain)",
    "https://example.org/mobility?ref=test",
  );
  await staff.p.getByLabel(/I verified/).check();
  await staff.click("Publish product");
  await staff.show("Test mobility aid · Published");
  await borrower.p.goto(base + "marketplace");
  await borrower.show("Test mobility aid");
  assert.match(
    await borrower.p.locator("a[rel~=sponsored]").getAttribute("href"),
    /ref=test/,
  );
  await keyButton("Search by voice");
  await borrower.p.evaluate(() => window.currentEquipmentMic.onresult({results:[[{transcript:"Show me ALIMCO."}]]}));
  await focused("#shop-search");
  assert.equal(await borrower.p.locator("#shop-search").inputValue(), "ALIMCO");
  await borrower.show("ALIMCO");
  await keyButton("Skip to products");
  await focused("#shop-results");
  await borrower.p.keyboard.press("Tab");
  await focused('.eqGrid a');
  await keyButton("Clear shop filters");
  assert.equal(await borrower.p.getByLabel("Search products or brands").inputValue(), "");
  await borrower.check();
  // Member resale: simulated data only; no sale or courier booking is sent.
  row = null;
  await owner.p.goto(base + "equipment");
  await owner.click("List equipment");
  await owner.field("Listing title", "Test resale wheelchair");
  await owner.p.getByLabel("Listing type").selectOption("sale");
  await owner.field("City", "Kanpur");
  await owner.field("Neighbourhood", "Civil Lines");
  await owner.field("Total resale price in ₹ (0 for giveaway)", "1500");
  await owner.p.getByLabel(/I have this real item/).check();
  await owner.click("Submit listing");
  await owner.show("Resale · In review");
  await staff.p.goto(base + "equipment");
  await staff.click("Review queue");
  await staff.click("Publish");
  await staff.show("Listing published.");
  await borrower.p.goto(base + "equipment");
  await borrower.click("Rent or borrow");
  assert.equal(await borrower.p.getByText("Test resale wheelchair", {exact:true}).count(), 0);
  await borrower.click("Resale");
  await borrower.show("For donated equipment, choose Rent or borrow.");
  assert.equal(await borrower.p.getByLabel(/Donated equipment only/).count(),0);
  assert.equal(await borrower.p.getByRole("button",{name:"Resale",exact:true}).getAttribute("aria-pressed"),"true");
  await borrower.show("Test resale wheelchair");
  await borrower.click("Request to buy");
  await borrower.p.getByLabel("Preferred handover").selectOption("delivery");
  await borrower.click("Send request");
  await borrower.show("Request sent. The owner can now review your dates.");
  await owner.click("Refresh");
  await owner.click("Approve");
  await owner.p.getByLabel("Delivery provider (only when delivery is selected)").selectOption("porter");
  await owner.field("Public pickup point and time", "Public library at noon");
  await owner.click("Confirm approval");
  await owner.click("Mark dispatched");
  await borrower.click("Refresh");
  await borrower.show("Porter");
  assert.equal(await borrower.p.getByRole("button", {name:"Check owner location"}).count(),0);
  await borrower.click("Confirm delivery received");
  await borrower.show("Completed");
  assert.equal(row.status,"Sold");
  assert.equal(await borrower.p.getByRole("button", {name:"Request return"}).count(),0);
  await borrower.check();
  assert.deepEqual(errors, []);
  console.log(
    "Three simulated accounts passed rental, resale, donation and product flows with accessibility checks.",
  );
} finally {
  await browser.close();
  await server.close();
}


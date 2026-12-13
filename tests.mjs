import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = await preview({
  build: { outDir: process.env.TEST_DIST || "dist" },
  preview: {
    port: Number(process.env.TEST_PORT || 4198),
    host: "127.0.0.1",
    strictPort: true,
  },
});
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--no-sandbox"],
  });
  const p = await browser.newPage();
  const errors = [];
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(e.message));
  let scans = 0;
  async function check(name) {
    scans++;
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const issues = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
    );
    if (issues.length) errors.push([name, issues]);
    if (process.env.CAPTURE)
      await p.screenshot({ path: "../" + name + ".png", fullPage: true });
  }
  for (const width of [1440, 920, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await p.goto(url);
    await p.waitForSelector("h1");
    assert.equal(await p.locator("header .brand").textContent(), "Abiliti360");
    assert.match(await p.title(), /Abiliti360$/);
    await check("home" + width);
    if (width <= 1088) {
      await p.getByLabel("Open navigation").click();
      await p.getByRole("dialog").getByText("How it works").click();
      await p.waitForURL("**/#how");
      await p.goto(url);
    }

    await p.getByLabel("Accessibility settings").focus();
    await p.keyboard.press("Enter");
    await p.getByRole("dialog").waitFor();
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog", { state: "detached" });
    assert.equal(
      await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
      "Accessibility settings",
    );
    await p.getByLabel("Accessibility settings").click();
    await p.getByLabel("Colour theme").selectOption("Dark");
    await p.getByLabel("Text size").selectOption("200%");
    await p.getByLabel("Reading layout").selectOption("Spacious");
    await p.getByLabel("Motion").selectOption("Reduced");
    await p.keyboard.press("Escape");
    await p.reload();
    await p.waitForSelector(
      "html[data-motion=Reduced][data-theme=Dark][data-layout=Spacious]",
    );
    assert.equal(
      await p.locator("html").evaluate((el) => el.style.fontSize),
      "200%",
    );
    for (const path of [
      "",
      "dashboard",
      "equipment",
      "community",
      "assistance",
      "volunteers",
      "rights",
      "travel",
      "schemes",
      "scholarships",
      "education",
      "jobs",
      "learning",
      "mentors",
      "events",
      "map",
      "saved",
      "notifications",
      "ai",
      "profile",
      "caregivers",
      "organizations",
      "admin",
      "tools",
      "settings",
    ]) {
      await p.goto(url + path);
      await p.waitForSelector("h1");
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        errors.push(["overflow", width, path]);
    }
    await p.getByLabel("Accessibility settings").click();
    assert.equal(await p.getByLabel("Colour theme").count(), 1);
    assert.equal(await p.locator("dialog").count(), 0);
    await p.getByLabel("Colour theme").selectOption("High contrast");
    await check("contrast" + width);
    await p.getByText("Reset preferences").click();
    await p.goto(url + "dashboard");
    await check("dashboard" + width);
    for (const route of [
      "events",
      "map",
      "saved",
      "notifications",
      "ai",
      "profile",
      "caregivers",
      "organizations",
      "admin",
      "tools",
    ]) {
      await p.goto(url + route);
      await p.waitForSelector("h1");
      await check(route + width);
    }
    await p.goto(url + "dashboard");
    if (width < 800) {
      await p.getByLabel("Open navigation").click();
      await p
        .locator("dialog summary")
        .filter({ hasText: "Support and mobility" })
        .click();
      await p.locator('dialog a[href="/equipment"]').click();
      await p.getByRole("searchbox").waitFor();
    }
    await p.goto(url + "equipment");
    await check("market" + width);
    const search = p.getByRole("searchbox");
    await search.fill("zzz");
    await p.getByText("No equipment matches these filters").waitFor();
    await p.getByText("Reset filters").click();
    await p
      .getByRole("combobox", { name: "City", exact: true })
      .selectOption("Lucknow");
    await p.getByLabel("Available only").check();
    assert.equal(await p.locator(".inventory article").count(), 3);
    await p.getByText("Reset filters").click();
    await p
      .getByRole("combobox", { name: "Price", exact: true })
      .selectOption("Rental");
    await p
      .getByRole("combobox", { name: "Handover", exact: true })
      .selectOption("Delivery");
    await p.getByLabel("From centre").selectOption("5 km");
    assert.equal(await p.locator(".inventory article").count(), 1);
    await p.getByLabel("View & request · Adjustable walker").click();
    await p.getByLabel("Duration in days").fill("3");
    await p.getByText("Equipment total · ₹135").waitFor();
    await check("request" + width);
    await p.getByText("Save demo request").click();
    await p.getByText("Pending", { exact: true }).waitFor();
    await p.reload();
    await p.getByText("My requests (1)").click();
    await check("tracking" + width);
    for (const next of ["acceptance", "delivery", "return"])
      await p.getByText("Simulate " + next).click();
    await p.getByText("Returned", { exact: true }).waitFor();
    await p.getByText("Delete record").click();
    await p.getByText("No requests yet.", { exact: false }).waitFor();
    for (const path of ["community", "volunteers", "assistance"]) {
      await p.goto(url + path);
      await p.waitForSelector(".community h1");
      await check(path + width);
    }
    for (const path of ["schemes", "travel", "rights", "scholarships"]) {
      await p.goto(url + path);
      await p.waitForSelector(".directory .guide");
      if (path === "travel" || path === "rights")
        await p.locator(".guide summary").first().click();
      await check(path + width);
      if (path === "scholarships") {
        const choose = (name, value) =>
          p.getByRole("combobox", { name }).selectOption(value);
        await choose("Study level", "Diploma or degree");
        await choose("Annual family income", "Above ₹2.5 to ₹8 lakh");
        assert.equal(await p.locator(".guide").count(), 2);
        await choose("Annual family income", "Above ₹8 lakh");
        await p
          .getByRole("heading", { name: "IIT Kanpur tuition exemption" })
          .waitFor();
        assert.equal(await p.locator(".guide").count(), 1);
        await choose("Coverage", "National only");
        await p.getByText("No matching resources").waitFor();
        await p.getByText("Clear filters").click();
        assert.equal(await p.locator(".guide").count(), 4);
      }
    }
    await p.goto(url + "education");
    await p.waitForSelector(".school");
    assert.equal(await p.locator(".school").count(), 3);
    await p.locator(".school summary").first().click();
    await check("colleges" + width);
    await p.getByRole("combobox", { name: "City" }).selectOption("Lucknow");
    assert.equal(await p.locator(".school").count(), 1);
    await p.locator(".school summary").click();
    await p.getByText(/₹4,105/).waitFor();
    await p.goto(url + "jobs");
    await p.waitForSelector(".job");
    assert.equal(await p.locator(".job").count(), 11);
    const sourceType = p.getByRole("combobox", { name: "Source type" });
    await sourceType.selectOption("Upcoming deadlines");
    await check("jobs" + width);
    await sourceType.selectOption("Career portals");
    assert.equal(await p.locator(".job").count(), 8);
    await p
      .getByRole("combobox", { name: "Category" })
      .selectOption("Internships");
    await p.getByRole("button", { name: /Track application · AICTE/ }).click();
    await p.getByLabel("Role and employer").fill("Design intern at ABC");
    await check("addRole" + width);
    await p.getByText("Add to tracker").click();
    await p.getByLabel("Stage for Design intern").selectOption("Interview");
    await p.reload();
    await p.getByText("My applications (1)").click();
    assert.equal(
      await p.getByLabel("Stage for Design intern").inputValue(),
      "Interview",
    );
    await check("tracker" + width);
    await p.getByText("Remove record").click();
    await p.getByText("My applications (0)").waitFor();
    await p.getByText("Preparation", { exact: true }).click();
    await check("prep" + width);
    await p.goto(url + "learning");
    const combo = (name) => p.getByRole("combobox", { name, exact: true });
    await combo("Career goal").selectOption({ label: "Data analyst" });
    await combo("Study pace").selectOption({ label: "1 hour per week" });
    await p.getByText(/About 7 weeks/).waitFor();
    await p.getByText("Take skill check").click();
    await check("assessment" + width);
    for (const [i, answer] of [1, 1, 2].entries())
      await p
        .locator('input[name="q' + i + '"]')
        .nth(answer)
        .check();
    await p.getByText("Update roadmap").click();
    await p.getByText(/2\/3 correct/).waitFor();
    await p.getByText("Review answers").click();
    await p.getByText(/The median is 3/).waitFor();
    await p.getByText("Review answers").click();
    assert.match(
      await p.locator(".practice label").first().innerText(),
      /Summarise results/,
    );
    await p.getByLabel("Summarise results").check();
    await combo("Study pace").selectOption({ label: "3 hours per week" });
    await p.reload();
    await p.getByText(/1 of 5 complete/).waitFor();
    await check("roadmap" + width);
    for (const name of [
      "Web developer",
      "Project coordinator",
      "Accessibility tester",
    ]) {
      await combo("Career goal").selectOption({ label: name });
      await p.getByText(/0 of 5 complete/).waitFor();
      assert.equal(await p.locator(".practice label").count(), 5);
    }
    await p.getByText("Find a mentor").click();
    await p.waitForSelector(".people");
    assert.equal(await p.locator(".people article").count(), 2);
    await combo("Language").selectOption("Hindi");
    await combo("Meeting format").selectOption("Audio");
    await p.getByText(/No matches. Try a different language/).waitFor();
    await p.getByText("Clear filters").click();
    await check("mentors" + width);
    await combo("Meeting format").selectOption("Text chat");
    await p.getByLabel("Request session with Meera Shah").click();
    await combo("Session language").selectOption("Hindi");
    await combo("Session goal").selectOption("Review my project");
    await check("session" + width);
    await p.getByText("Save demo request").click();
    await p.getByText(/Hindi · Text chat/).waitFor();
    await p.reload();
    await p.getByText("My sessions (1)").click();
    await p.getByText("Simulate completion").click();
    await combo("Practice feedback").selectOption("Helpful");
    await check("feedback" + width);
    await p.getByText("Remove record").click();
    await p.getByRole("button", { name: "Discover mentors" }).click();
    await p.getByLabel("Request session with Meera Shah").click();
    await p.getByText("Save demo request").click();
    await p.getByText("Cancel request").click();
    await p.getByText(/No sessions saved/).waitFor();
    await p.evaluate(() => localStorage.removeItem("abiliti360.learning.v1"));
  }
  await p.clock.setFixedTime(new Date("2026-12-13T10:00:00+05:30"));
  await p.goto(url + "jobs");
  const type = p.getByRole("combobox", { name: "Source type" });
  await type.selectOption("PwBD reservation");
  assert.equal(await p.locator(".job").count(), 1);
  await p.getByText("Assistant Legislative Counsel", { exact: true }).waitFor();
  await type.selectOption("Upcoming deadlines");
  assert.equal(await p.locator(".job").count(), 3);
  await p.clock.setFixedTime(new Date("2027-01-01T18:00:00+05:30"));
  await p.reload();
  await type.selectOption("Upcoming deadlines");
  await p.getByText(/No matches. Try a different keyword/).waitFor();
  await type.selectOption("Past deadlines");
  assert.equal(await p.locator(".job").count(), 3);
  assert.equal(await p.locator(".job button").count(), 0);
  await p.goto(url + "schemes");
  await p.waitForSelector(".guide");
  assert.equal(await p.locator(".guide").count(), 13);
  for (const card of await p.locator(".guide").all()) {
    await card.locator("summary").click();
    assert.equal(await card.locator("time").count(), 1);
    assert.ok((await card.locator("li").count()) >= 2);
    const links = await card
      .locator("a")
      .evaluateAll((as) => as.map((a) => a.href));
    assert.ok(links.length >= 2);
    for (const href of links)
      assert.match(href, /^https:\/\/[a-z0-9.-]+\.(gov\.in|nic\.in|ac\.in)\//);
  }
  await p.getByRole("searchbox").fill("पेंशन");
  await p.getByRole("heading", { name: "UP Divyang pension" }).waitFor();
  assert.equal(await p.locator(".guide").count(), 1);
  await p.getByRole("searchbox").fill("adip");
  await p.locator(".caution").waitFor();
  await p.getByText("Clear filters").click();
  await p.getByRole("combobox", { name: "Topic" }).selectOption("Pension");
  assert.equal(await p.locator(".guide").count(), 1);
  const click = async (name) =>
    p.getByText(name, { exact: true }).first().click();
  const visible = async (name) =>
    p.getByText(name, { exact: true }).first().waitFor();
  await p.setViewportSize({ width: 1440, height: 970 });
  await p.goto(url + "equipment");
  await p.getByRole("searchbox").fill("missing");
  await click("Ask the community");
  await visible("Ask about equipment");
  assert.equal(await p.getByLabel("Show my city").isChecked(), false);
  await p
    .getByLabel("Details")
    .fill("Please compare a weekend loan with rental options.");
  await p.getByLabel("Show my city").check();
  await click("Save help request");
  await click("Simulate invite");
  await p.reload();
  await visible("Demo invitation to Neha");
  await click("Hide city");
  await visible("City hidden. Local matching is off.");
  assert.equal(await p.getByText("Demo invitation to Neha").count(), 0);
  await click("Mark resolved");
  await visible("Resolved");
  await click("Delete post");
  await click("Ask a question");
  await p.getByLabel("Your question").fill("Can I try the demo?");
  await p.getByLabel("Details").fill("test@example.org");
  await click("Post question");
  await p.getByRole("alert").waitFor();
  await p.getByLabel("Details").fill("I need help navigating the app.");
  await click("Post question");
  await click("Add a reply");
  await p.getByLabel("Your reply").first().fill("Open the community menu.");
  await click("Post reply");
  await visible("Open the community menu.");
  await click("Delete post");
  await click("Mark helpful");
  await visible("Helpful · 1");
  await click("Block Riya");
  await click("Moderation");
  await click("Unblock Riya");
  await p.keyboard.press("Escape");
  await click("Report");
  await click("Hide post");
  await click("Moderation");
  await click("Restore post");
  await p.keyboard.press("Escape");
  await click("Find volunteers");
  await click("Become a volunteer");
  await p.getByLabel("Include my city").check();
  await click("Save volunteer profile");
  await visible("Your demo profile");
  await p
    .getByRole("combobox", { name: "Volunteer location" })
    .selectOption("Lucknow");
  assert.equal(await p.locator(".community article").count(), 2);
  await p.goto(url + "community");
  await click("Offer help");
  await visible("Withdraw offer");
  await click("Withdraw offer");
  await click("Moderation");
  await click("Reset community demo");
  await click("Confirm reset");
  await visible("Demo restored.");
  await p.goto(url + "events");
  await p.getByLabel("Event type").selectOption("Workshop");
  await p.waitForURL(/kind=Workshop/);
  await p.getByLabel("Host-listed access").selectOption("Lift");
  await p.getByRole("status").filter({ hasText: "1 result" }).waitFor();
  assert.equal(await p.locator("article").count(), 1);
  await p
    .getByRole("button", { name: "Save Keyboard-first coding lab" })
    .click();
  await p.getByText("View venue", { exact: true }).click();
  await p.getByLabel("Show Orchard Studio").press("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.id), "code");
  await p
    .getByRole("combobox", { name: "City", exact: true })
    .selectOption("Lucknow");
  await p.getByText(/No matches/).waitFor();
  await p.goto(url + "saved");
  await p
    .getByRole("button", { name: "Remove Keyboard-first coding lab" })
    .click();
  await p.goto(url + "schemes");
  await p.getByRole("button", { name: /Bookmark guide UDID/ }).click();
  await p.goto(url + "saved");
  await p.getByRole("button", { name: /Remove UDID/ }).click();
  await p.goto(url + "ai");
  await p.getByRole("searchbox").fill("छात्रवृत्ति");
  await p
    .getByRole("heading", { name: "Pre-matric scholarship", exact: true })
    .waitFor();
  await p.getByRole("searchbox").fill("xyzxyz");
  await p.getByText(/No reviewed match/).waitFor();
  await p.goto(url + "tools");
  await p.getByLabel(/Open a UTF/).setInputFiles({
    name: "sample.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("पढ़ना"),
  });
  await p.getByText("पढ़ना", { exact: true }).last().waitFor();
  await p.getByRole("button", { name: "Clear text" }).click();
  assert.equal(await p.getByRole("textbox").inputValue(), "");
  await p.goto(url + "schemes");
  await p.getByRole("button", { name: /Bookmark guide UDID/ }).click();
  await p.getByRole("button", { name: /Bookmark guide UP Divyang/ }).click();
  await p.getByRole("button", { name: /Remove bookmark UP Divyang/ }).waitFor();
  await p.goto(url + "saved");
  await p.locator("article").nth(1).waitFor();
  assert.equal(await p.locator("article").count(), 2);
  const routes = await p
    .locator("aside a")
    .evaluateAll((links) => links.map((a) => [a.href, a.textContent]));
  assert.equal(routes.length, 24);
  for (const [href, title] of routes) {
    await p.goto(href);
    await p.waitForSelector("h1");
    if (!href.endsWith("dashboard"))
      assert.equal(await p.locator("h1").textContent(), title);
  }
  await p.goto(url + "missing");
  await p.getByText("Page not found").waitFor();
  console.log(
    "Checked",
    routes.length,
    "routes, 404, preferences, mobile navigation and marketplace requests and community flows and resource filters and career tracking, deadlines and learning, mentorship and axe scans",
    scans,
    JSON.stringify(errors),
  );
  assert.deepEqual(errors, []);
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
}

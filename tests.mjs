import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = await preview({
  preview: { port: 4198, host: "127.0.0.1", strictPort: true },
});
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(e.message));
  async function check(name) {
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
    await p.getByLabel("Colour theme").selectOption("High contrast");
    await check("contrast" + width);
    await p.getByText("Reset preferences").click();
    await p.goto(url + "dashboard");
    await check("dashboard" + width);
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
  }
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
    "routes, 404, preferences, mobile navigation and marketplace requests and community flows and 45 axe scans",
    JSON.stringify(errors),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

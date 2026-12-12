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
    for (const path of ["", "dashboard", "settings"]) {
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
      await p.getByText("Planned", { exact: true }).waitFor();
    }
  }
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
    "routes, 404, preferences, mobile navigation and 15 axe scans",
    JSON.stringify(errors),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

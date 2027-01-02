import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  preview: { port: 4211, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", (error) => console.log("Browser error:", error.message));
  page.setDefaultTimeout(10000);
  const base = server.resolvedUrls.local[0];
  // Simulate a failed lazy bundle without contacting a production API.
  await page.route("**/assets/Caregivers-*.js", (r) => r.abort());
  await page.goto(base + "caregivers");
  await page
    .getByRole("heading", { name: "This page could not open" })
    .waitFor();
  await page.getByRole("button", { name: "Reload page" }).waitFor();
  assert.equal(await page.locator("header").count(), 1);
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await page.waitForURL(base + "dashboard");
  await page.getByRole("heading", { name: "Your dashboard", level: 1 }).waitFor();
  assert.equal(await page.getByText("This page could not open").count(), 0);
  await page.unroute("**/assets/Caregivers-*.js");
  await page.goto(base + "caregivers");
  await page.getByRole("heading", { name: "Caregiver Support", level: 1 }).waitFor();
  assert.equal(await page.getByText("This page could not open").count(), 0);
  // Use the service search on the landing page, where it is available at
  // every viewport. The workspace header has a separate responsive menu.
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  desktop.setDefaultTimeout(10000);
  await desktop.goto(base);
  await desktop.waitForSelector("h1");
  const search = desktop.getByRole("button", { name: "Search services" });
  await search.focus();
  await search.press("Enter");
  const dialog = desktop.getByRole("dialog", { name: "Search services" });
  await dialog.waitFor();
  const titleId = await dialog.getAttribute("aria-labelledby");
  assert.ok(titleId);
  assert.equal(await dialog.evaluate((node) => document.getElementById(node.getAttribute("aria-labelledby"))?.textContent), "Search services");
  await desktop.getByRole("searchbox", { name: "Find a service" }).fill("wheelchair");
  await dialog.locator('a[href="/equipment"]').waitFor();
  await desktop.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.equal(await search.evaluate(node => node === document.activeElement), true);

  // Responsive homepage navigation must remain available when its desktop
  // navigation is hidden, including at the larger 68rem breakpoint.
  const mobile = await browser.newPage({ viewport: { width: 390, height: 850 } });
  mobile.setDefaultTimeout(10000);
  for (const width of [390, 720, 900]) {
    await mobile.setViewportSize({ width, height: 850 });
    await mobile.goto(base);
    const openMenu = mobile.getByRole("button", { name: "Open navigation" });
    assert(await openMenu.isVisible(), "Missing homepage menu at " + width);
    await openMenu.press("Enter");
    const menu = mobile.getByRole("dialog", { name: "Menu" });
    const links = menu.getByRole("navigation", { name: "Main" }).getByRole("link");
    assert.deepEqual(await links.allTextContents(), ["Resources", "Partners", "About"]);
    await menu.getByRole("link", { name: "Resources" }).press("Enter");
    await mobile.waitForURL("**/#resources");
    await menu.waitFor({ state: "detached" });
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mobile.goto(base);
    await openMenu.press("Enter");
    await menu.getByRole("link", { name: "About" }).press("Enter");
    await mobile.waitForURL("**/#about");
    await menu.waitFor({ state: "detached" });
    await mobile.goto(base);
    await openMenu.press("Enter");
    await menu.getByRole("link", { name: "Partners" }).press("Enter");
    await mobile.waitForURL("**/organizations");
    await menu.waitFor({ state: "detached" });
    await mobile.waitForFunction(() => document.activeElement === document.querySelector("main"));
  }
  await mobile.setViewportSize({ width: 1440, height: 900 });
  await mobile.goto(base);
  assert(await mobile.locator("header nav").isVisible());
  assert(!(await mobile.getByRole("button", { name: "Open navigation" }).isVisible()));
  await mobile.getByRole("button", { name: "Accessibility settings" }).click();
  await mobile.getByLabel("Text size").selectOption("200%");
  await mobile.getByRole("dialog").getByRole("button", { name: "Close" }).press("Enter");
  assert(await mobile.getByRole("button", { name: "Open navigation" }).isVisible());
  await mobile.getByRole("button", { name: "Open navigation" }).press("Enter");
  assert.equal(await mobile.getByRole("dialog").getByRole("navigation", { name: "Main" }).getByRole("link").count(), 3);
  await mobile.keyboard.press("Escape");
  await mobile.close();
  console.log("Homepage menu passed 390/720/900/1440px and 200% text size");

  // Hynes has a white-on-dark hero, while the language toggle uses the
  // current theme's page background. Check both language states and themes.
  const contrast = await browser.newPage({ viewport: { width: 390, height: 850 } });
  await contrast.goto(base + "ai?agent=hynes");
  const language = contrast.locator(".hyHero button");
  await language.waitFor();
  for (const theme of ["Light", "Dark", "High contrast"]) {
    await contrast.evaluate((theme) => { document.documentElement.dataset.theme = theme; }, theme);
    for (let i = 0; i < 2; i++) {
      const ratio = await language.evaluate((element) => {
        function luminance(colour) {
          const channels = colour.match(/[\d.]+/g).slice(0, 3).map((x) => Number(x) / 255);
          const [r, g, b] = channels.map((x) => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        }
        const style = getComputedStyle(element);
        const a = luminance(style.color), b = luminance(style.backgroundColor);
        return (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05);
      });
      assert(ratio >= 4.5, theme + " Hynes language contrast " + ratio);
      await language.press("Enter");
    }
  }
  await contrast.close();
  console.log("Hynes language contrast passed Light/Dark/High contrast and both languages");

  // Confirm the real keyboard boundaries, not simply the presence of a dialog.
  const keyboard = await browser.newPage({ viewport: { width: 390, height: 850 } });
  for (const [route, name, lastName] of [
    ["community", "Ask a question", "Post question"],
    ["equipment", "View & request · Folding wheelchair", "Save demo request"],
  ]) {
    await keyboard.goto(base + route);
    const opener = keyboard.getByRole("button", { name, exact: true }).first();
    await opener.press("Enter");
    const active = keyboard.getByRole("dialog");
    const first = active.getByRole("button", { name: "Close", exact: true });
    const last = active.getByRole("button", { name: lastName, exact: true });
    await first.focus();
    await keyboard.keyboard.press("Shift+Tab");
    assert(await last.evaluate((element) => element === document.activeElement));
    await keyboard.keyboard.press("Tab");
    assert(await first.evaluate((element) => element === document.activeElement));
    await keyboard.keyboard.press("Escape");
    await active.waitFor({ state: "detached" });
    assert(await opener.evaluate((element) => element === document.activeElement));
    await opener.click();
    await first.click();
    await active.waitFor({ state: "detached" });
    assert(await opener.evaluate((element) => element === document.activeElement));
  }
  await keyboard.goto(base + "community");
  const workspace = keyboard.getByRole("button", { name: "Open navigation" });
  await workspace.press("Enter");
  const menu = keyboard.getByRole("dialog", { name: "Menu" });
  const closeMenu = menu.getByRole("button", { name: "Close", exact: true });
  const finalGroup = menu.locator("details").last();
  const finalSummary = finalGroup.locator("summary");
  assert(!(await finalGroup.evaluate((element) => element.open)));
  await closeMenu.focus();
  await keyboard.keyboard.press("Shift+Tab");
  assert(await finalSummary.evaluate((element) => element === document.activeElement));
  await keyboard.keyboard.press("Tab");
  assert(await closeMenu.evaluate((element) => element === document.activeElement));
  await finalSummary.press("Enter");
  const finalLink = finalGroup.getByRole("link").last();
  await closeMenu.focus();
  await keyboard.keyboard.press("Shift+Tab");
  assert(await finalLink.evaluate((element) => element === document.activeElement));
  await keyboard.keyboard.press("Tab");
  assert(await closeMenu.evaluate((element) => element === document.activeElement));
  await keyboard.keyboard.press("Escape");
  await menu.waitFor({ state: "detached" });
  assert(await workspace.evaluate((element) => element === document.activeElement));
  await keyboard.close();
  console.log("Dialog forward/reverse Tab, collapsed/expanded details, Escape and Close passed");

  // Verify the actual reload control independently from dashboard navigation.
  await page.route("**/assets/Caregivers-*.js", (r) => r.abort());
  await page.reload();
  await page.getByRole("heading", { name: "This page could not open" }).waitFor();
  await page.unroute("**/assets/Caregivers-*.js");
  await page.getByRole("button", { name: "Reload page" }).click();
  await page.getByRole("heading", { name: "Caregiver Support", level: 1 }).waitFor();
  console.log(
    "PASS: lazy-route failure, dashboard recovery, reload recovery, accessible dialog and Escape focus restoration",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

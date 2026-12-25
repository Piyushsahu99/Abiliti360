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
  // The workspace search button is hidden in the mobile layout; check its\n  // focus restoration at a viewport where the control is actually visible.\n  await page.setViewportSize({ width: 1280, height: 844 });
  await page.reload();
  await page.getByRole("heading", { name: "Caregiver Support", level: 1 }).waitFor();
  const search = page.getByRole("button", { name: "Search services" });
  await search.focus();
  await search.press("Enter");
  const dialog = page.getByRole("dialog");
  try {
    await dialog.waitFor();
  } catch (error) {
    console.log("Dialog state", await page.evaluate(() => ({
      dialogs: [...document.querySelectorAll("dialog")].map(d => ({ open: d.open, text: d.textContent?.slice(0, 100) })),
      active: document.activeElement?.outerHTML.slice(0, 250),
      body: document.body.innerText.slice(0, 1000)
    })));
    throw error;
  }
  assert.ok(await dialog.getAttribute("aria-labelledby"));
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.equal(
    await page.evaluate(() => document.activeElement?.textContent?.trim()),
    "Search services",
  );
  console.log(
    "PASS: lazy-route failure, dashboard recovery, reload recovery, accessible dialog and Escape focus restoration",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

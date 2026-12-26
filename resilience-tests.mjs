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

import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4294, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const url = server.resolvedUrls.local[0];
  const context = await browser.newContext();
  const p = await context.newPage();
  await p.goto(url);
  await p.evaluate(async () => {
    await navigator.serviceWorker.register("/updates-sw.js");
    await navigator.serviceWorker.ready;
  });

  const [worker] = context.serviceWorkers();
  await worker.evaluate(() => {
    self.registration.showNotification = async (title, options) => {
      self.requested = [title, options.body];
      self.tag = options.tag;
    };
  });
  await worker.evaluate(() => {
    const event = new Event("push");
    event.waitUntil = (p) => (self.delivery = p);
    self.dispatchEvent(event);
    return self.delivery;
  });
  const msg = await worker.evaluate(
    () => self.tag === "abiliti360-updates" && self.requested,
  );
  assert.deepEqual(msg, ["Abiliti360", "Check your updates · अपनी सूचनाएँ देखें"]);
  console.log(
    "Worker handled a synthetic push and called the simulated notification API",
  );
} finally {
  await browser.close();
  await server.close();
}

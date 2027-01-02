import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  preview: { host: "127.0.0.1", port: 4352, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const errors = [];
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(8000);
  const base = server.resolvedUrls.local[0];
  p.on("pageerror", (e) => errors.push(e.message));
  const videos = [];
  p.on("request", (req) => {
    if (/\/avi\/greeting\./.test(req.url())) videos.push(req.url());
  });
  const toggle = p.getByRole("button", {
    name: /(?:Play|Pause|Retry) Avi animation/,
  });
  const video = p.locator(".aviScene video");
  async function playing() {
    await p.locator(".aviScene").scrollIntoViewIfNeeded();
    await p.waitForFunction(
      () => {
        const v = document.querySelector(".aviScene video");
        return (
          v?.currentTime > 0 &&
          !v.paused &&
          v.loop &&
          v.muted &&
          !v.controls &&
          v.dataset.playing === "true"
        );
      },
      null,
      { timeout: 8000 },
    );
  }
  for (const [route, width] of [
    ["ai", 320],
    ["chat", 360],
    ["ai?agent=hynes", 390],
  ]) {
    await p.setViewportSize({ width, height: 850 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    videos.length = 0;
    await p.goto(base + route);
    await p.locator('.aviScene canvas[data-portrait="welcome"]').waitFor();
    assert.equal(videos.length, 0);
    await toggle.press("Enter");
    await playing();
    await p.evaluate(() => navigator.connection?.dispatchEvent(new Event("change")));
    await playing();
    assert.deepEqual(
      await video.boundingBox(),
      await p.locator(".aviScene canvas").boundingBox(),
    );
    await toggle.press("Space");
    assert.equal(await video.count(), 0);
    assert(await toggle.evaluate((el) => el === document.activeElement));
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.evaluate(() => navigator.connection?.dispatchEvent(new Event("change")));
    await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await video.count(), 0);
    await toggle.press("Enter");
    await playing();
    await p.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      route + " overflow",
    );
    await p.evaluate(
      () => (document.documentElement.dataset.motion = "Reduced"),
    );
    await video.waitFor({ state: "detached" });
    console.log(
      route,
      width,
      "inline loop, motion preferences, keyboard, 200% passed",
    );
  }
  await p.goto(base + "ai");
  await playing();
  await p
    .getByRole("button", { name: "Kanpur mein wheelchair aur scheme" })
    .click();
  await p.getByText("3 guides, 6 related results").waitFor();
  await p.locator(".support").getByText("हिन्दी", { exact: true }).click();
  await p.getByText("3 गाइड, 6 अन्य परिणाम").waitFor();
  assert.equal(
    await p.locator(".support textarea").inputValue(),
    "Kanpur mein wheelchair aur scheme",
  );
  await playing();
  console.log("Hinglish query and results preserved on Hindi switch");
  await p.route("**/avi/*", (r) => r.abort());
  await p.goto(base + "ai");
  await p.locator(".aviScene").scrollIntoViewIfNeeded();
  await p.getByText(/Animation unavailable/).waitFor();
  assert.equal(await video.count(), 0);
  assert(
    await p.locator(".aviScene canvas").evaluate(
      (c) =>
        !c.dataset.portrait &&
        c
          .getContext("2d")
          .getImageData(0, 0, 520, 520)
          .data.some((x) => x),
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Blocked-media recovery and canvas fallback passed");
} finally {
  await browser.close();
  await server.close();
}

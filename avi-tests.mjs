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
  const open = p.getByRole("button", { name: /Watch Avi’s greeting/ });
  for (const [route, width] of [
    ["ai", 320],
    ["chat", 360],
    ["ai?agent=hynes", 390],
  ]) {
    await p.setViewportSize({ width, height: 850 });
    videos.length = 0;
    await p.goto(base + route);
    await p.locator('.aviScene canvas[data-portrait="welcome"]').waitFor();
    assert.equal(await p.locator(".aviGreeting video").count(), 0);
    assert.equal(videos.length, 0);
    await open.press("Enter");
    const video = p.locator(".aviGreeting video");
    assert(
      await video.evaluate(
        (v) => v.paused && !v.autoplay && v.controls && v.muted,
      ),
    );
    await p.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      route + " overflow",
    );
    await video.evaluate((v) => v.play());
    await p.waitForFunction(
      () => document.querySelector(".aviGreeting video").currentTime > 0,
    );
    await p.getByRole("button", { name: "Close greeting" }).press("Enter");
    assert(await open.evaluate((el) => el === document.activeElement));
    assert.equal(await video.count(), 0);
    // A close initiated while the video/native controls retain focus should
    // return focus to the disclosure, not leave it on the document body.
    await open.press("Enter");
    await video.focus();
    assert(await video.evaluate((el) => el === document.activeElement));
    await p.getByRole("button", { name: "Close greeting" }).evaluate((el) => el.click());
    assert(await open.evaluate((el) => el === document.activeElement));
    assert.equal(await video.count(), 0);
    console.log(
      route,
      width,
      "passed lazy media, keyboard, 200%, playback and focus",
    );
  }
  await p.route("**/avi/*", (r) => r.abort());
  await p.goto(base + "ai");
  await open.click();
  const failedVideo = p.locator(".aviGreeting video");
  await failedVideo.focus();
  assert(await failedVideo.evaluate((el) => el === document.activeElement));
  await failedVideo.evaluate((v) => v.play().catch(() => {}));
  await p.getByText(/Video unavailable/).waitFor();
  assert(await p.getByRole("button", { name: "Close greeting" }).evaluate((el) => el === document.activeElement));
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

import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4297, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 850 } });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        window.rec = this;
      }
      stop() {
        window.stopped = true;
      }
      abort() {
        window.aborted = true;
      }
    };
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        cancel() {
          window.cancelled = true;
        },
        speak(u) {
          window.answer = u;
        },
      },
    });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.getByRole("link", { name: "Voice assistant", exact: true }).click();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const avi = p.locator(".aviScene canvas");
  const pose = () => avi.getAttribute("data-pose");
  const portrait = (name) =>
    p.locator(`.aviScene canvas[data-portrait="${name}"]`).waitFor();
  await portrait("welcome");
  assert.equal(await pose(), "ready");
  // A slow reaction must show the procedural speaking pose, not the old
  // welcome portrait (the canvas pixels and marker must both change).
  await p.emulateMedia({ reducedMotion: "reduce" });
  const welcome = await avi.evaluate((c) => c.toDataURL());
  let unblockTalk;
  const talkPending = new Promise((resolve) => (unblockTalk = resolve));
  let talkRequested;
  const talkStarted = new Promise((resolve) => (talkRequested = resolve));
  await p.route("**/avi/talk.webp", async (route) => {
    talkRequested();
    await talkPending;
    await route.continue();
  });
  try {
    await click("Meet Avi");
    await talkStarted;
    assert.equal(await pose(), "speaking");
    assert.match(await p.evaluate(() => window.answer.text), /Avi/);
    assert.equal(await avi.getAttribute("data-portrait"), null);
    assert.notEqual(await avi.evaluate((c) => c.toDataURL()), welcome);
  } finally {
    unblockTalk();
  }
  await portrait("talk");
  await p.unroute("**/avi/talk.webp");
  await click("Stop reading");
  await portrait("welcome");
  // The reaction-specific cache must keep the correct welcome pixels.
  assert.equal(await avi.evaluate((c) => c.toDataURL()), welcome);
  await click("Meet Avi");
  await portrait("talk");
  const still = await avi.evaluate((c) => c.toDataURL());
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  assert.equal(still === (await avi.evaluate((c) => c.toDataURL())), true);
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.getByLabel("Read typed replies aloud").check();
  await p.locator(".support textarea").fill("Hello Avi");
  await click("Find matches");
  assert.match(await p.evaluate(() => window.answer.text), /Avi/);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await click("Stop Avi");
  await p.getByLabel("Read typed replies aloud").uncheck();
  await click("Ask by voice");
  assert.equal(await pose(), "listening");
  await portrait("listen");
  await click("Stop listening");
  assert(await p.evaluate(() => window.stopped && !window.aborted));
  await p.evaluate(() =>
    window.rec.onresult({
      results: [[{ transcript: "railway" }], [{ transcript: "concession" }]],
    }),
  );
  await p.getByText("Card application help", { exact: true }).waitFor();
  assert.match(
    await p.evaluate(() => window.answer.text),
    /Indian Railways|concession card/,
  );
  const firstPart = await p.evaluate(() => window.answer.text);
  await p.evaluate(() => window.answer.onend());
  assert.notEqual(await p.evaluate(() => window.answer.text), firstPart);
  await p.keyboard.press("Escape");
  assert(await p.evaluate(() => window.cancelled));
  await click("Ask by voice");
  await p.evaluate(() => window.rec.onend());
  await p.getByText(/No words detected/).waitFor();
  await click("Ask by voice");
  await p.evaluate(() => window.rec.onerror({ error: "network" }));
  await p.getByText(/Speech service offline/).waitFor();
  await portrait("care");
  await p.locator(".support").getByText("हिन्दी", { exact: true }).click();
  await p.locator(".aviCheck summary").click();
  await click("जाँच शुरू करें");
  await p.evaluate(() =>
    window.rec.onresult({ results: [[{ transcript: "नमस्ते" }]] }),
  );
  await p.waitForFunction(() =>
    window.answer?.text.includes("अवि ने आपकी आवाज़ सुनी"),
  );
  assert.equal(await p.evaluate(() => window.answer.lang), "hi-IN");
  await p.evaluate(() => window.answer.onend());
  await click("आवाज़ नहीं आई");
  await p.getByText(/मीडिया वॉल्यूम/).waitFor();
  await click("जाँच शुरू करें");
  await p.locator(".aviCheck summary").click();
  await p.getByRole("button", { name: "बोलकर पूछें", exact: true }).waitFor();
  assert.equal(await p.evaluate(() => window.aborted), true);
  await click("बोलकर पूछें");
  assert.equal(await p.evaluate(() => window.rec.lang), "hi-IN");
  await p.evaluate(() =>
    window.rec.onresult({ results: [[{ transcript: "मुझे नौकरी चाहिए" }]] }),
  );
  await p.waitForFunction(() => window.answer?.lang === "hi-IN");
  assert.match(await p.evaluate(() => window.answer.text), /नौकर|रोज़गार/);
  await click("पढ़ना रोकें");
  await click("बोलकर पूछें");
  await p.evaluate(() => window.rec.onerror({ error: "not-allowed" }));
  await p.getByText(/माइक की अनुमति दें/).waitFor();
  await p.locator(".support textarea").fill("यूडीआईडी");
  await click("खोजें");
  await p.getByText("कार्ड आवेदन सहायता").waitFor();
  await click("जवाब सुनें");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
  );
  await p.locator("summary").filter({ hasText: "वेब पर खोजें" }).click();
  assert.equal(
    new URL(
      await p.locator(".webOption a").getAttribute("href"),
    ).searchParams.get("q"),
    "यूडीआईडी",
  );
  await p.locator(".support textarea").fill("reference 123456789");
  await click("खोजें");
  assert.equal(await p.locator(".webOption").count(), 0);
  await p.goto(server.resolvedUrls.local[0] + "chat");
  await click("Read a notice");
  await p
    .getByLabel("Public notice text")
    .fill("Apply by 01-06-2027. Attach a certificate. Generic text.");
  await click("Highlight key lines");
  await p.getByText(/Dates — Apply by 01-06-2027/).waitFor();
  assert.doesNotMatch(await p.locator(".exLog").innerText(), /Generic text/);
  await click("Local guides");
  await click("Start hands-free");
  await p.evaluate(() => {
    window.firstRec = window.rec;
    window.rec.onresult({ results: [[{ transcript: "Hi Avi" }]] });
  });
  await p.waitForFunction(() => window.answer?.text.includes("Avi"));
  await p.evaluate(() => window.answer.onend());
  await p.waitForFunction(() => window.rec !== window.firstRec);
  await p.evaluate(() =>
    window.rec.onresult({ results: [[{ transcript: "stop" }]] }),
  );
  await p.getByRole("button", { name: "Start hands-free" }).waitFor();
  await click("Ask by voice");
  await p.evaluate(() =>
    window.rec.onresult({
      results: [[{ transcript: "mujhe wheelchair section mein le chalo" }]],
    }),
  );
  await p.waitForURL("**/equipment");
  assert.deepEqual(errors, []);
  console.log(
    "English and Hindi voice, speech playback, Escape, denied permission, typed fallback and card steps passed",
  );
} finally {
  await browser.close();
  await server.close();
}

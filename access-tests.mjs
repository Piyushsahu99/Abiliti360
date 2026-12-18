import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4277, strictPort: true },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  for (const width of [320, 1280]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6000);
    await p.addInitScript((local) => {
      const speech = new EventTarget();
      window.spoken = [];
      speech.cancel = () => {};
      speech.getVoices = () => [{ lang: "hi-IN", localService: local }];
      speech.speak = (u) => {
        window.spoken.push(u.text);
        setTimeout(() => u.onend(), 1);
      };
      Object.defineProperty(window, "speechSynthesis", { value: speech });
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: class {
          constructor(text) {
            this.text = text;
          }
        },
      });
    }, width > 320);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto(base);
    await click("Accessibility settings");
    await p
      .getByText("Text reader and quick messages", { exact: true })
      .click();
    await click("हिन्दी");
    await click("कृपया लिखकर बताइए।");
    await p.locator("dialog .bigMessage").waitFor();
    await p.keyboard.press("Escape");
    const input = p.getByRole("textbox", { name: "Type or paste text" });
    const sample = "मुझे थोड़ा और समय चाहिए। ".repeat(16);
    await input.fill(sample);
    if (width === 320) await p.getByText(/No local Hindi voice/).waitFor();
    else {
      await click("Read aloud");
      await p.getByText("Finished reading.").waitFor();
      assert.equal(
        await p.evaluate(() => window.spoken.join("")),
        sample.trim(),
      );
    }
    await click("Show large text");
    assert.equal(
      await p.locator("dialog .bigMessage").textContent(),
      sample.trim(),
    );
    await click("Done");
    await click("Clear text");
    assert.equal(await input.inputValue(), "");
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.deepEqual(
      await p.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
    await click("Accessibility settings");
    await p.getByLabel("Text size").selectOption("200%");
    await p.getByLabel("Colour theme").selectOption("High contrast");
    await p.keyboard.press("Escape");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await p.close();
  }
  console.log(
    "Quick messages, large text, local voice simulation, unavailable voice, 200% and axe passed",
  );
} finally {
  await browser.close();
  await server.close();
}

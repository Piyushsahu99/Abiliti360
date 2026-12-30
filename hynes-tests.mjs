import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4316, strictPort: true },
});
const url = server.resolvedUrls.local[0];
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 360, height: 860 } });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) => {
    const req = r.request();
    if (req.url().startsWith(url)) return r.continue();
    if (req.url().endsWith(".execute-api.us-east-1.amazonaws.com/index")) {
      assert.equal(req.method(), "GET");
      return r.fulfill({
        json: {
          Twilio: {
            checked: Math.floor(Date.now() / 1000),
            items: [
              {
                id: "feed-00000000000000000001",
                title: "Support analyst",
                area: "Remote India",
                url: "https://job-boards.greenhouse.io/twilio/jobs/12",
              },
            ],
          },
        },
      });
    }
    errors.push(req.url());
    return r.abort();
  });
  await p.goto(url + "ai");
  await p.getByRole("link", { name: /Hynes ·/ }).click();
  await p.getByRole("heading", { name: "Hynes" }).waitFor();
  await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  async function check() {
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const problems = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
          },
        })
      ).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    assert.deepEqual(problems, []);
  }
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const room = p.locator(".hyRoom");
  await room.locator("summary").press("Enter");
  await btn("Show example and self-check").press("Space");
  await room.getByText("Self-check", { exact: true }).waitFor();
  await btn("Next exercise").click();
  assert.equal(await room.getByText("Self-check", { exact: true }).count(), 0);
  await btn("Clear communication").click();
  await room.getByText("Ask for captions before an interview.").waitFor();
  await btn("Indian Sign Language").click();
  for (let n = 0; n < 3; n++) {
    assert.equal(await room.getByRole("link").getAttribute("href"), "/academy?lesson=" + n);
    await btn(n === 2 ? "Finish practice" : "Next exercise").click();
  }
  await btn("Practise again").click();
  await check();
  await p.locator(".hyHero button").click();
  await room.getByText("भारतीय सांकेतिक भाषा", { exact: true }).first().waitFor();
  await p.locator(".hyHero button").click();
  await room.locator("summary").click();
  const goal = p.getByLabel("Your goal");
  await goal.fill("learn skills for remote jobs");
  await goal.press("Enter");
  await p.getByRole("link", { name: /Support analyst/ }).waitFor();
  await check();
  await btn("Also try · Skills tutor").click();
  await p.locator(".hyPractice fieldset button").first().click();
  await check();
  await btn("Equipment guide").click();
  await p.getByRole("link", { name: "Donate", exact: true }).first().waitFor();
  await check();
  await btn("Schemes guide").click();
  await p.getByText("DEPwD programmes").waitFor();
  await check();
  await btn("Travel planner").click();
  await p.locator(".hyPractice input").first().check();
  await check();
  await p.locator(".hyHero button").click();
  await p
    .getByRole("heading", { name: "यात्रा साथी", exact: true })
    .first()
    .waitFor();
  await p.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await check();
  assert.deepEqual(errors, []);
  console.log(
    "Five Hynes tools, cross-topic handoff, jobs, keyboard, Hindi, 200% text and axe passed",
  );
} finally {
  await b.close();
  await server.close();
}

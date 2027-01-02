import { createServer } from "vite";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4265, strictPort: true },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  for (const width of [320, 1280]) {
    const p = await browser.newPage({ viewport: { width, height: 940 } });
    await p.route("**.execute-api.us-east-1.amazonaws.com/index", (route) =>
      route.fulfill({
        json: {
          Twilio: {
            checked: Math.floor(Date.now() / 1000),
            items: [
              {
                id: "feed-00000000000000000001",
                title: "Support engineer",
                area: "Remote India",
                url: "https://job-boards.greenhouse.io/twilio/jobs/12",
              },
              {
                id: "feed-00000000000000000002",
                title: "Support engineer",
                area: "Remote India",
                url: "https://job-boards.greenhouse.io.invalid/twilio/jobs/13",
              },
            ],
          },
        },
      }),
    );
    p.setDefaultTimeout(5500);
    const check = async () => {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      assert.deepEqual(
        await p.evaluate(async () =>
          (
            await window.axe.run({
              runOnly: {
                type: "tag",
                values: [
                  "wcag2a",
                  "wcag2aa",
                  "wcag21a",
                  "wcag21aa",
                  "wcag22aa",
                ],
              },
            })
          ).violations.map((v) => [v.id, v.nodes[0].target]),
        ),
        [],
      );
    };
    await p.goto(base + "opportunities", {waitUntil:"domcontentloaded", timeout:30000});
    const tools = p.getByRole("navigation", {name: "Opportunity tools"});
    await tools.getByText("Jobs & applications").press("Enter");
    await p.locator(".opportunities .job").first().waitFor();
    await tools.getByText("Check scheme eligibility").press("Enter");
    await p.locator(".matches").waitFor();
    assert.equal(await tools.locator('[aria-current="page"]').innerText(), "Check scheme eligibility");
    const field = (label) => p.getByLabel(label).first();
    const pension = p
      .locator("article")
      .filter({ hasText: "UP Divyang pension" });
    await pension.getByText("More details needed").waitFor();
    await field(/Certified disability/).selectOption("1");
    await field("Age in years").fill("18");
    await field("Domicile").selectOption("1");
    await p.locator(".matches summary").click();
    await field("Receiving another pension").selectOption("2");
    await field("Annual income for UP").fill("46080");
    await pension.getByText("Matches checked criteria").waitFor();
    await field("Annual income for UP").fill("46081");
    await pension.getByText("Criteria to review").waitFor();
    await field("Domicile").selectOption("2");
    await pension.getByText("Matches checked criteria").waitFor();
    await check();
    await p.getByRole("button", { name: "हिन्दी इंटरफ़ेस" }).click();
    await p.getByText("उत्तर प्रदेश दिव्यांग पेंशन", { exact: true }).waitFor();
    await p.reload();
    await p.getByRole("heading", { name: "छह योजनाओं की जाँच करें" }).waitFor();
    assert.equal(await field("उम्र (वर्ष)").inputValue(), "");
    await p.getByRole("link", { name: "कौशल के अनुसार नौकरियाँ", exact: true }).click();
    await field("कौशल या पद अंग्रेज़ी में").fill("engineer");
    await field("काम या भर्ती की पसंद").selectOption("remote");
    await p.locator(".matches article").first().waitFor();
    assert.equal(await p.locator(".matches article").count(), 1);
    assert(
      (await p.locator(".matches article").allTextContents()).every(
        (text) => /Remote/i.test(text) && /engineer/i.test(text),
      ),
    );
    await check();
    await p.goto(base + "impact");
    await p.getByRole("heading", { name: "मेरा योगदान" }).waitFor();
    await check();
    await p.close();
  }
  console.log(
    "UP pension boundaries, Hindi persistence, private answers, remote matches and guest impact passed",
  );
} finally {
  await browser.close();
  await server.close();
}

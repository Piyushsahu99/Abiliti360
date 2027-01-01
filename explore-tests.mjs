import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4298, strictPort: true },
});
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 800 } });
  p.setDefaultTimeout(5500);
  const errors = [],
    outside = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) => {
    if (r.request().url() === "https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index") {
      assert.equal(r.request().method(), "GET");
      assert.equal(r.request().headers().authorization, undefined);
      return r.fulfill({json: {}});
    }
    if (r.request().url().startsWith(base)) return r.continue();
    outside.push(r.request().url());
    return r.abort();
  });
  const main = p.locator("main");
  const button = (name) => main.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const visit = async (path) => {
    await p.goto(base + path);
    await main.locator("h1").waitFor();
  };
  async function check(page) {
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const issues = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((x) => [x.id, x.nodes[0].target]),
    );
    assert.deepEqual(issues, [], page + " " + JSON.stringify(issues));
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page + " overflow",
    );
  }
  await visit("chat");
  await click("Find a job");
  await click("What next?");
  await main.getByText(/Choose a role/).waitFor();
  await main.locator("textarea").fill("ISL");
  await main.locator("textarea").press("Enter");
  await main.locator('.exLog a[href="/academy"]').waitFor();
  await main.locator("textarea").fill("example 12345678");
  await click("Send");
  assert(!(await main.locator(".exLog").innerText()).includes("12345678"));
  await check("chat");
  await click("Clear chat");
  assert.equal(await main.locator(".exSent").count(), 0);
  await p.addInitScript(() => {
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        speak(msg) {
          window.spoken = msg.text;
        },
        cancel() {
          window.spoken = "";
        },
      },
    });
  });
  await visit("academy");
  const finder = main.locator(".signFinder");
  const wordSearch = finder.getByRole("searchbox");
  await wordSearch.fill("watr");
  await finder.getByText(/Similar spelling/).waitFor();
  await finder.getByRole("button", { name: /Water/ }).press("Space");
  await finder.getByText("पीने का पानी कहाँ मिलेगा?").waitFor();
  assert.equal(await finder.locator(".sfMessage a").getAttribute("href"),
    "https://www.youtube.com/channel/UC3AcGIlqVI4nJWCwHgHFXtg/search?query=Water");
  await wordSearch.fill("पानी");
  assert.equal(await finder.locator(".sfMessage").count(), 0);
  await finder.getByRole("button", {name: /Water/}).waitFor();
  await wordSearch.fill("naukri");
  await finder.getByRole("button", {name:/Job/}).waitFor();
  await wordSearch.fill("zzzzzzzz");
  await finder.getByText(/No match/).waitFor();
  await finder.getByRole("button", {name:"Everyday"}).click();
  await click("Listen Greetings in ISL");
  assert.match(await p.evaluate(() => window.spoken), /Pause after a greeting/);
  await p.keyboard.press("Escape");
  await button("Listen Greetings in ISL").waitFor();
  assert.equal(await p.evaluate(() => window.spoken), "");
  await click("Listen Greetings in ISL");
  await click("Listen ISL alphabet");
  await button("Stop reading ISL alphabet").waitFor();
  assert.match(await p.evaluate(() => window.spoken), /Practise the first/);
  await click("Stop reading ISL alphabet");
  await check("academy");
  assert.equal(outside.length, 0);
  await click("Play Greetings in ISL");
  assert.match(
    await main.locator("iframe").getAttribute("src"),
    /youtube-nocookie.com\/embed\/U66xltPxeGw/,
  );
  const lesson = main.getByRole("checkbox", {
    name: /Mark complete Greetings/,
  });
  assert(!(await lesson.isChecked()));
  await lesson.check();
  await visit("dashboard");
  await main.getByText("Lessons · 1/6").waitFor();
  await check("practice summary");
  await main.getByRole("link", { name: /Next lesson/ }).click();
  await p.waitForSelector("#lesson-1:focus");
  assert.equal(await main.locator("iframe").count(), 0);
  await p.reload();
  await lesson.waitFor();
  assert(await lesson.isChecked());
  await click("Braille");
  await main.getByLabel(/English letters only/).fill("abz");
  await click("z 3");
  await main.getByText(/Raised dots 1, 3, 5, 6/).waitFor();
  await check("braille");
  await visit("guides");
  assert.equal(await main.locator("article").count(), 8);
  await check("guides");
  await click("Blog");
  await main.getByLabel("Show articles").selectOption("Jobs");
  assert.equal(await main.locator("details").count(), 2);
  await main.locator("summary").first().click();
  await check("articles");
  await click("AI tools");
  await main.locator("textarea").fill("Data analyst");
  await main.getByText(/Data analyst — Ask/).waitFor();
  await check("ai");
  await visit("guides?tab=free");
  assert.equal(await main.locator(".freeCard").count(),18);
  await main.getByLabel("GitHub open-source projects only").check();
  assert.equal(await main.locator(".freeCard").count(),9);
  await main.getByLabel("Access category").selectOption("AI and OCR");
  assert.equal(await main.locator(".freeCard").count(),3);
  await main.getByRole("heading",{name:"whisper.cpp"}).waitFor();
  await main.getByLabel("Access category").selectOption("all");
  await main.getByLabel("GitHub open-source projects only").uncheck();
  await main.getByLabel("Search assistive resources").fill("NVDA");
  assert.equal(await main.locator(".freeCard").count(),2);
  await check("free resource directory");
  await visit("academy?topic=resources");
  await main.getByRole("heading",{name:"Free and accessible tools"}).waitFor();
  await check("free learning resources");
  await visit("games?game=unknown");
  await main.getByRole("heading",{name:"How to play"}).waitFor();
  assert.equal(await main.getByRole("button",{name:"Braille quiz",exact:true}).getAttribute("aria-pressed"),"true");
  await visit("games?game=memory");
  await main.getByRole("heading",{name:"How to play"}).waitFor();
  assert.equal(await main.locator(".memory-card").count(),6);
  await main.getByRole("button",{name:"Card 1, hidden",exact:true}).focus();
  await p.keyboard.press("Space");
  assert.equal(await main.locator(".memory-card[aria-pressed=true]").count(),1);
  await click("New round");
  assert.equal(await main.locator(".memory-card[aria-pressed=true]").count(),0);
  await click("4 pairs");
  assert.equal(await main.locator(".memory-card").count(),8);
  await check("memory game");
  await click("3 pairs");
  for (const pairs of [3,4,6]) {
    const hidden = main.locator(".memory-card[aria-pressed=false]");
    for (let i=0;i<pairs;i++) {
      await hidden.first().click();
      await click("Show a hint");
      const hint = await main.getByRole("status").innerText();
      const partner = hint.match(/Try card (\d+)/);
      assert(partner, hint);
      await click("Card " + partner[1] + ", hidden");
      assert.equal(await hidden.count(), (pairs-i-1)*2);
      if (pairs===3 && i===0) {
        await hidden.first().click();
        await click("Show a hint");
        const answer=(await main.getByRole("status").innerText()).match(/Try card (\d+)/)[1];
        await hidden.filter({hasNotText:answer}).first().click();
        await click("Continue");
        assert.equal(await main.getByRole("status").innerText(),"Choose any card.");
      }
    }
    await main.getByText(/All pairs matched!/).waitFor();
    if (pairs<6) await click("Next level");
  }
  await click("Play from level 1");
  assert.equal(await main.locator(".memory-card").count(),6);
  await visit("games?game=signs");
  await main.getByRole("heading",{name:"How to play"}).waitFor();
  assert.equal(await main.locator("iframe").count(),0,"External video loads only on demand");
  await click("I need additional help");
  await main.getByText("Correct! Additional help.",{exact:true}).waitFor();
  await check("sign practice");
  // Test the missing-bank fallback independently of production asset availability.
  const manifest = "**/isl-bank/manifest.json";
  await p.route(manifest, r => r.fulfill({json:{version:1,source:"RealSign62/RealSign-Indian-Sign-Language-Dataset",license:"CC0-1.0",images:[]}}));
  await click("Start photo quiz");
  await main.getByText(/The complete reviewed photo bank is not available yet/).waitFor();
  await check("unavailable photo bank fallback");
  await p.unroute(manifest);
  // Synthetic image fixture only for testing mechanics, never shipped as sign data.
  await p.route(manifest, r => r.fulfill({json:{version:1,source:"RealSign62/RealSign-Indian-Sign-Language-Dataset",license:"CC0-1.0",images:[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(letter=>({letter,path:"/isl-bank/"+letter+".png"}))}}));
  const photos = "**/isl-bank/*.png";
  await p.route(photos, r=>r.fulfill({contentType:"image/png",body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC","base64")}));
  await click("Start photo quiz");
  const quiz = main.locator(".isl-image-quiz");
  await quiz.locator("img").waitFor();
  const letter = (await quiz.locator("img").getAttribute("src")).split("/").pop().split(".")[0];
  await quiz.getByRole("button",{name:letter,exact:true}).click();
  await quiz.getByText("Correct!",{exact:true}).waitFor();
  await quiz.getByText(/Score 1/).waitFor();
  await click("Next photograph");
  await quiz.getByText(/Question 2/).waitFor();
  await p.unroute(manifest);
  await p.unroute(photos);
  await visit("community");
  const search = main.getByRole("searchbox", {name: "Search sample discussions"});
  await search.fill("zz-no-such-example");
  await main.getByRole("heading",{name:"No matching sample posts"}).waitFor();
  await click("Clear filters");
  await main.getByText(/Can someone help me plan a step-free route/).waitFor();
  await p.emulateMedia({reducedMotion:"reduce"});
  for (const width of [360,390,768,1280]) {
    await p.setViewportSize({width,height:800});
    await check("community Chromium viewport "+width);
  }
  await p.setViewportSize({width:360,height:800});
  await p.emulateMedia({reducedMotion:"no-preference"});
  await visit("games?game=safety");
  for (const answer of ["Keep it private","Check the original employer notice","Open the official portal yourself","Keep it private and report pressure"]) {
    await click(answer);
    await main.getByText("Correct!",{exact:true}).waitFor();
    await check("digital safety game");
    await p.keyboard.press("Enter");
  }
  await main.getByText("Score: 4/4",{exact:true}).waitFor();
  await visit("games?game=communication");
  await click("Please write the instructions");
  await check("communication game");
  await visit("games?game=sequence");
  await click("8");
  await check("sequence game");
  await visit("games?game=dots");
  await click("Check letter");
  await main.getByText(/Raise 1, 4/).waitFor();
  await check("Dot studio");
  await button("Dot 1").focus();
  for (const dot of [1, 4]) {
    assert(
      await button("Dot " + dot).evaluate(
        (el) => el === document.activeElement,
      ),
    );
    await p.keyboard.press("Space");
    assert.equal(
      await button("Dot " + dot).getAttribute("aria-pressed"),
      "true",
    );
    await p.keyboard.press("Tab");
  }
  for (let i = 0; i < 4; i++) await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  await main.getByText(/Build A/).waitFor();
  await main.locator(".dotPad button:focus").waitFor();
  assert.equal(
    await button("Dot 1").getAttribute("aria-describedby"),
    "dot-target",
  );
  for (const pattern of ["1", "2345"]) {
    await button("Dot 1").focus();
    for (const key of pattern) await p.keyboard.press(key);
    await click("Check letter");
  }
  await main.getByText(/Word complete/).waitFor();
  await click("Next word");
  await main.getByText(/Build S/).waitFor();
  await visit("games");
  for (let i = 1; i <= 5; i++) {
    await main.locator(".exBox .exRow button").first().click();
    if (i === 2) {
      const saved = await main.getByRole("status").innerText();
      await visit("dashboard");
      await main.getByRole("link", { name: /Resume question 2/ }).click();
      await main.getByText(saved, { exact: true }).waitFor();
      assert(await main.locator(".exBox .exRow button").first().isDisabled());
    }
    await check("quiz" + i);
    await click(i === 5 ? "Play again" : "Next question");
  }
  await click("Word echo");
  await main.getByText(/Word echo · 3/).waitFor();
  for (let i = 0; i < 5; i++) {
    const words = (await main.getByRole("status").innerText()).split(" · ");
    assert.equal(words.length, 3 + i);
    await click("Hide and repeat");
    for (const w of words) await click(w);
    if (i === 0) {
      await visit("dashboard");
      await main.getByRole("link", { name: /Play level 2/ }).click();
      await main.getByText(/Word echo · 4/).waitFor();
    } else if (i < 4) await click("Next level");
  }
  await main.getByText("All five levels complete!").waitFor();
  await check("memory");
  await visit("dashboard");
  await main.getByText("Highest level cleared · 5/5").waitFor();
  await main.getByText(/Best score · [0-5]\/5/).waitFor();
  await click("Reset lesson and game progress");
  await click("Keep progress");
  await main.getByText("Lessons · 1/6").waitFor();
  await click("Reset lesson and game progress");
  await click("Yes, clear practice");
  await main.getByText("Lessons · 0/6").waitFor();
  await main.getByText("Best score · —").waitFor();
  await p.getByLabel("हिन्दी इंटरफ़ेस").click();
  for (const page of [
    "dashboard",
    "academy?topic=braille",
    "guides?tab=blog",
    "games",
    "games?game=dots",
    "games?game=safety",
    "guides?tab=free",
    "chat",
  ]) {
    await visit(page);
    await p.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await check("Hindi " + page);
  }
  assert.deepEqual(errors, []);
  assert(
    outside.every((url) => url.startsWith("https://www.youtube-nocookie.com/")),
  );
  console.log(
    "Support, lesson audio controls, completion, quiz and level resume, reset and Hindi 200% passed",
  );
} finally {
  await browser.close();
  await server.close();
}

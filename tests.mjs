import feed from "./src/opportunities/feed.json" with { type: "json" };
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { preview } from "vite";
const server = await preview({
  preview: { port: 4198, host: "127.0.0.1", strictPort: true },
});
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(e.message));
  async function check(name) {
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const issues = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
    );
    if (issues.length) errors.push([name, issues]);
    if (process.env.CAPTURE)
      await p.screenshot({ path: "../" + name + ".png", fullPage: true });
  }
  const evidence = await browser.newPage();
  evidence.setDefaultTimeout(8000);
  const stamp = Math.floor(Date.now()/1000);
  const date = new Date(stamp*1000).toISOString().slice(0,10);
  let available = true;
  await evidence.route("https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index", route =>
    available ? route.fulfill({json:{DEPwD:{checked:stamp,items:[{title:"Test scholarship",url:"https://depwd.gov.in/en/scholarship/"}]}}})
      : route.fulfill({status:503,body:"Unavailable"}));
  for (const path of ["dashboard","opportunities"]) {
    await evidence.goto(url+path);
    await evidence.getByText("DEPwD programme pages checked (UTC) · "+date,{exact:false}).waitFor();
  }
  available = false;
  await evidence.goto(url+"dashboard");
  await evidence.getByText(/Programme refresh unavailable/).waitFor();
  await evidence.close();
  for (const width of [320,360,390]) {
    const demo = await browser.newPage({viewport:{width,height:820}});
    demo.setDefaultTimeout(15000);
    const session = await demo.context().newCDPSession(demo);
    await session.send("Network.enable");
    if (width === 360) await session.send("Network.emulateNetworkConditions", {
      offline:false, latency:150, downloadThroughput:128000, uploadThroughput:64000
    });
    await demo.route("**/*", route => route.request().url().startsWith(url) && route.request().resourceType() !== "image" ? route.continue() : route.abort());
    const enter = async locator => {
      await locator.focus();
      await demo.keyboard.press("Enter");
    };
    const checkPage = async () => {
      assert.equal(await demo.locator("h1").count(),1);
      assert(await demo.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Overflow " + width + " " + demo.url());
    };
    await demo.goto(url);
    await demo.getByRole("link",{name:"Sign in",exact:true}).waitFor();
    if(width === 320){
      await enter(demo.getByLabel("Accessibility settings"));
      await demo.getByLabel("Colour theme").selectOption("High contrast");
      await demo.getByLabel("Text size").focus();
      await demo.getByLabel("Text size").selectOption("200%");
      assert(await demo.getByLabel("Text size").evaluate(el=>document.activeElement===el));
      await demo.keyboard.press("Escape");
    }
    await enter(demo.getByText("Try interactive demo",{exact:true}));
    await demo.getByRole("heading",{name:"Ask Avi",exact:true}).waitFor();
    await checkPage();
    await enter(demo.getByText("Kanpur mein wheelchair aur scheme"));
    await demo.locator("h2.demo-focus:focus").waitFor();
    await demo.keyboard.press("Tab");
    await demo.keyboard.press("Enter");
    await demo.locator("h3.demo-focus:focus").waitFor();
    await checkPage();
    await demo.keyboard.press("Tab");
    await demo.keyboard.press("Enter");
    await demo.getByLabel("Duration in days").fill("3");
    await enter(demo.getByText("Save demo request"));
    for (const step of ["acceptance","pickup","return"]) {
      await demo.locator("#demo-step-0:focus").waitFor();
      await demo.keyboard.press("Tab");
      assert.equal((await demo.locator(":focus").innerText()).trim(),"Simulate " + step);
      await demo.keyboard.press("Enter");
    }
    await demo.getByText("Returned",{exact:true}).waitFor();
    await checkPage();
    await demo.keyboard.press("Tab");
    await demo.keyboard.press("Enter");
    await demo.waitForURL(url+"schemes?adip");
    await demo.getByText(/ADIP/).first().waitFor();
    await demo.close();
    console.log("Guided guest journey passed",width);
  }
  for (const width of [1440, 920, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await p.goto(url);
    await p.waitForSelector("h1");
    assert.equal(await p.locator("header .brand").textContent(), "Abiliti360");
    assert.match(await p.title(), /Abiliti360$/);
    const journeys = p.getByRole("region", { name: "Behind every search is a real need." });
    assert.equal(await journeys.getByRole("link").count(), 3);
    assert.equal(await journeys.getByRole("link", { name: "Find equipment" }).getAttribute("href"), "/equipment");
    assert.equal(await journeys.getByRole("link", { name: "Plan assistance" }).getAttribute("href"), "/assistance");
    assert.equal(await journeys.getByRole("link", { name: "Explore opportunities" }).getAttribute("href"), "/opportunities");
    await journeys.getByText(/not user testimonials/).waitFor();
    const starts = p.getByRole("navigation", {name:"Start here"});
    assert.deepEqual(await starts.locator("a").evaluateAll(links=>links.map(a=>a.getAttribute("href"))), ["/equipment","/assistance","/opportunities","/academy"]);
    assert.equal(await p.getByRole("link",{name:"Register an organization",exact:true}).getAttribute("href"),"/organizations");
    assert.equal(await p.locator(".homeServices details a[href='/community']").count(),1);
    await p.locator(".campusFrame img").evaluate(img=>img.decode());
    await check("home" + width);
    await p.getByRole("button", { name: "Search services" }).click();
    const finder = p.getByRole("searchbox", { name: "Find a service" });
    await finder.focus();
    await finder.fill("wheelchair");
    await p.locator('dialog a[href="/equipment"]').waitFor();
    await check("finder" + width);
    await finder.fill("zzzzzzzz");
    await p.getByText(/No matches/).waitFor();
    await finder.fill("caregiver support");
    await finder.press("Enter");
    await p.waitForURL(url + "caregivers");
    await p.goto(url);
    await p.getByLabel("Accessibility settings").focus();
    await p.keyboard.press("Enter");
    await p.getByRole("dialog").waitFor();
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog", { state: "detached" });
    assert.equal(
      await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
      "Accessibility settings",
    );
    await p.getByLabel("Accessibility settings").click();
    await p.getByLabel("Colour theme").selectOption("Dark");
    await p.getByLabel("Text size").selectOption("200%");
    await p.getByLabel("Reading layout").selectOption("Spacious");
    await p.getByLabel("Motion").selectOption("Reduced");
    await p.keyboard.press("Escape");
    await p.reload();
    await p.waitForSelector(
      "html[data-motion=Reduced][data-theme=Dark][data-layout=Spacious]",
    );
    assert.equal(
      await p.locator("html").evaluate((el) => el.style.fontSize),
      "200%",
    );
    for (const path of [
      "",
      "dashboard",
      "profile",
      "saved",
      "notifications",
      "opportunities",
      "admin",
      "organizations",
      "marketplace",
      "donate",
      "equipment",
      "community",
      "chat",
      "assistance",
      "volunteers",
      "rights",
      "travel",
      "schemes",
      "scholarships",
      "education",
      "jobs",
      "learning",
      "mentors",
      "ai",
      "map",
      "events",
      "settings",
    ]) {
      await p.goto(url + path);
      await p.waitForSelector("h1");
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        errors.push(["overflow", width, path]);
    }
    await p.getByLabel("Colour theme").selectOption("High contrast");
    await check("contrast" + width);
    if (width === 320) {
      for (const [route, selector] of [["chat", ".aviWorkspace"], ["community", ".communityIntro"]]) {
        await p.goto(url + route);
        await p.waitForSelector(selector);
        await check(route + "-high-contrast-200");
      }
      await p.goto(url + "settings");
    }
    await p.getByText("Reset preferences").click();
    await p.goto(url + "profile");
    await p.getByLabel("Nickname").fill("Asha");
    await p.getByLabel("Preferred location").selectOption("Remote");
    await p.getByLabel("Reminder window").selectOption("30");
    for (const topic of ["Jobs", "Free learning", "Scholarships"])
      await p.getByRole("checkbox", { name: topic, exact: true }).check();
    await check("profile" + width);
    await p.getByText("Save profile", { exact: true }).click();
    await p.getByText("Profile saved on this device.").waitFor();
    await p.goto(url + "schemes");
    await p.getByRole("button", { name: "Save · UP Divyang pension" }).click();
    await p.goto(url + "saved");
    const day = await p.getByLabel("Follow-up date").getAttribute("min");
    await p.getByLabel("Follow-up date").fill(day);
    await p.getByText("Set follow-up").click();
    await p.getByText("Follow-up saved.").waitFor();
    await check("saved" + width);
    await p.goto(url + "notifications");
    await p.getByText(/Today · Personal follow-up/).waitFor();
    await check("notifications" + width);
    await p.getByText("Mark all as read").click();
    await p.reload();
    await p.getByText("0 unread", { exact: true }).waitFor();
    await p.getByText("Mark unread", { exact: true }).click();
    await p.goto(url + "dashboard");
    await p.getByText("Welcome, Asha!").waitFor();
    await p.getByText("Remote match", { exact: true }).first().waitFor();

    await check("dashboard" + width);
    if (width < 800) {
      await p.getByLabel("Open navigation").click();
      await p
        .locator("dialog summary")
        .filter({ hasText: "Support and mobility" })
        .click();
      await p.locator('dialog a[href="/equipment"]').click();
      await p.getByRole("searchbox").waitFor();
    }
    await p.goto(url + "saved");
    await p.getByText("Remove saved item").click();
    await p.getByText("No saved resources yet.").waitFor();
    await p.goto(url + "opportunities");
    await p.waitForSelector(".hub .guide");
    await p.getByLabel("Listing source").selectOption("Government index");
    await p.getByText("Show more opportunities").click();
    assert.ok((await p.locator(".hub article").count()) > 8);
    await p.getByLabel("Opportunity category").selectOption("Scholarships");
    await p.getByText("Scholarship", { exact: true }).waitFor();
    await p.getByText("Clear filters").click();
    await p.getByRole("button", { name: "Browse trusted organisations" }).click();
    await p.getByLabel("Opportunity category").selectOption("Workshops");
    await p.getByText("Indian Sign Language training", { exact: true }).waitFor();
    await p.getByText("Clear filters").click();
    if (width === 1440) {
      const indexUrl = "https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index";
      const future = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      const notice = { title: "Fixture accessibility workshop", category: "Workshops",
        start: future, end: future, url: "https://yestoaccess.in/events/fixture/" };
      await p.route(indexUrl, route => route.fulfill({
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        json: { "APD events": { checked: Math.floor(Date.now()/1000), items: [
          notice, notice, { ...notice, title: "Unsafe fixture", url: "https://example.org/fixture" },
          { ...notice, title: "Expired fixture", start: "2020-01-01", end: "2020-01-01",
            url: "https://yestoaccess.in/events/expired/" }
        ] } }
      }));
      await p.reload();
      await p.getByRole("button", { name: "Dated organiser notices" }).click();
      await p.getByText(notice.title, { exact: true }).waitFor();
      assert.equal(await p.locator(".hub article").count(), 1);
      assert.equal(await p.getByText("Unsafe fixture").count(), 0);
      assert.equal(await p.getByText("Expired fixture").count(), 0);
      await check("inclusive-index-" + width);
      await p.unroute(indexUrl);
      await p.reload();
    }
    await p.getByText("Clear filters").click();
    await check("hub" + width);
    await p.getByText("Submit an opportunity").click();
    const fillPost = async () => {
      await p.getByLabel("Organisation name").fill("Sample Collective");
      await p.getByLabel("Opportunity title").fill("Inclusive design sprint");
      await p
        .getByRole("combobox", { name: "Category", exact: true })
        .selectOption("Hackathons");
      await p.getByLabel("Source URL").fill("https://example.org/sprint");
      await p.getByLabel("Closing day").fill("2099-01-20");
      await p
        .getByLabel("Location, eligibility")
        .fill("Kanpur · Open to students · Step-free entry and captions");
    };
    await fillPost();
    await check("submit" + width);
    await p.getByText("Submit for review").click();
    await p.getByText("Saved for local review.").waitFor();
    await fillPost();
    await p.getByText("Submit for review").click();
    await p.getByText(/Duplicate listing/).waitFor();
    await p.getByText("Review queue", { exact: true }).click();
    await p.getByLabel("I checked the source").check();
    await check("moderate" + width);
    await p.getByText("Approve locally").click();
    await p.getByText(/View approved demo listings/).click();
    await p.getByText("Inclusive design sprint", { exact: true }).waitFor();
    await p.goto(url + "admin");
    await p.getByText("Unpublish").click();
    await p.getByText("Rejected", { exact: true }).waitFor();
    await p.goto(url + "organizations");
    await p.getByText("Remove submission").click();
    await p.getByText("No current submissions.").waitFor();
    if (width === 1440 || width === 320) {
      await p.goto(url + "marketplace");
      await p.waitForSelector(".eqGrid article");
      await check("product-marketplace" + width);
      await p.goto(url + "donate");
      await p.waitForSelector(".giveSteps");
      await check("donation" + width);
    }
    await p.goto(url + "equipment");
    await p.waitForSelector(".marketIntro");
    await check("market" + width);
    const search = p.getByRole("searchbox");
    await search.fill("zzz");
    await p.getByText("No equipment matches these filters").waitFor();
    await p.getByText("Reset filters").click();
    await p
      .getByRole("combobox", { name: "City", exact: true })
      .selectOption("Lucknow");
    await p.getByLabel("Available only").check();
    assert.equal(await p.locator(".inventory article").count(), 3);
    await p.getByText("Reset filters").click();
    await p
      .getByRole("combobox", { name: "Price", exact: true })
      .selectOption("Rental");
    await p
      .getByRole("combobox", { name: "Handover", exact: true })
      .selectOption("Delivery");
    await p.getByLabel("From centre").selectOption("5 km");
    assert.equal(await p.locator(".inventory article").count(), 1);
    await p.getByLabel("View & request · Adjustable walker").click();
    await p.getByLabel("Duration in days").fill("3");
    await p.getByText("Equipment total · ₹135").waitFor();
    await check("request" + width);
    await p.getByText("Save demo request").click();
    await p.getByText("Pending", { exact: true }).waitFor();
    await p.locator("#demo-step-0:focus").waitFor();
    await p.reload();
    await p.getByText("My requests (1)").click();
    await check("tracking" + width);
    for (const next of ["acceptance", "delivery", "return"])
      await p.getByText("Simulate " + next).click();
    await p.getByText("Returned", { exact: true }).waitFor();
    await p.getByText("Delete record").click();
    await p.getByText("No requests yet.", { exact: false }).waitFor();
    await p.goto(url + "chat");
    await p.waitForSelector(".aviWorkspace");
    await p.getByRole("button", { name: "Find a job", exact: true }).click();
    await p.locator(".aviExchange .exReply").waitFor();
    await check("chat-glass" + width);
    await p.getByRole("button", { name: "Clear chat", exact: true }).click();
    assert.equal(await p.locator(".aviExchange").count(), 0);
    for (const path of ["community", "volunteers", "assistance"]) {
      await p.goto(url + path);
      await p.waitForSelector(".community h1");
      await check(path + width);
    }
    for (const path of ["schemes", "travel", "rights", "scholarships"]) {
      await p.goto(url + path);
      await p.waitForSelector(".directory .guide");
      if (path === "travel" || path === "rights")
        await p.locator(".guide summary").first().click();
      await check(path + width);
      if (path === "scholarships") {
        const choose = (name, value) =>
          p.getByRole("combobox", { name }).selectOption(value);
        await choose("Study level", "Diploma or degree");
        await choose("Annual family income", "Above ₹2.5 to ₹8 lakh");
        assert.equal(await p.locator(".guide").count(), 2);
        await choose("Annual family income", "Above ₹8 lakh");
        await p
          .getByRole("heading", { name: "IIT Kanpur tuition exemption" })
          .waitFor();
        assert.equal(await p.locator(".guide").count(), 1);
        await choose("Coverage", "National only");
        await p.getByText("No matching resources").waitFor();
        await p.getByText("Clear filters").click();
        assert.equal(await p.locator(".guide").count(), 4);
      }
    }
    await p.goto(url + "education");
    await p.waitForSelector(".school");
    assert.equal(await p.locator(".school").count(), 3);
    await p.locator(".school summary").first().click();
    await check("colleges" + width);
    await p.getByRole("combobox", { name: "City" }).selectOption("Lucknow");
    assert.equal(await p.locator(".school").count(), 1);
    await p.locator(".school summary").click();
    await p.getByText(/₹4,105/).waitFor();
    await p.goto(url + "jobs");
    await p.waitForSelector(".directoryIntro");
    await p.waitForSelector(".job");
    const total = await p.locator(".job").count();
    const sourceType = p.getByRole("combobox", { name: "Source type" });
    await sourceType.selectOption("Imported listings");
    const importedCount = await p.locator(".job").count();
    assert.equal(total, 13 + importedCount);
    assert.ok(
      importedCount <= Object.values(feed).flatMap((x) => x.items).length,
    );
    await sourceType.selectOption("Disability employment");
    await p.getByText("EnAble India", { exact: true }).waitFor();
    await check("employment" + width);
    await sourceType.selectOption("Upcoming deadlines");
    await check("jobs" + width);
    await sourceType.selectOption("Career portals");
    assert.equal(await p.locator(".job").count(), 10);
    await p
      .getByRole("combobox", { name: "Category" })
      .selectOption("Internships");
    await p.getByRole("button", { name: /Track application · AICTE/ }).click();
    await p.getByLabel("Role and employer").fill("Design intern at ABC");
    await check("addRole" + width);
    await p.getByText("Add to tracker").click();
    await p.getByLabel("Stage for Design intern").selectOption("Interview");
    await p.reload();
    await p.getByText("My applications (1)").click();
    assert.equal(
      await p.getByLabel("Stage for Design intern").inputValue(),
      "Interview",
    );
    await check("tracker" + width);
    await p.getByText("Remove record").click();
    await p.getByText("My applications (0)").waitFor();
    await p.getByText("Preparation", { exact: true }).click();
    await check("prep" + width);
    await p.goto(url + "learning");
    const combo = (name) => p.getByRole("combobox", { name, exact: true });
    await combo("Career goal").selectOption({ label: "Data analyst" });
    await combo("Study pace").selectOption({ label: "1 hour per week" });
    await p.getByText(/About 7 weeks/).waitFor();
    await p.getByText("Take skill check").click();
    await check("assessment" + width);
    for (const [i, answer] of [1, 1, 2].entries())
      await p
        .locator('input[name="q' + i + '"]')
        .nth(answer)
        .check();
    await p.getByText("Update roadmap").click();
    await p.getByText(/2\/3 correct/).waitFor();
    await p.getByText("Review answers").click();
    await p.getByText(/The median is 3/).waitFor();
    await p.getByText("Review answers").click();
    assert.match(
      await p.locator(".practice label").first().innerText(),
      /Summarise results/,
    );
    await p.getByLabel("Summarise results").check();
    await combo("Study pace").selectOption({ label: "3 hours per week" });
    await p.reload();
    await p.getByText(/1 of 5 complete/).waitFor();
    await check("roadmap" + width);
    for (const name of [
      "Web developer",
      "Project coordinator",
      "Accessibility tester",
    ]) {
      await combo("Career goal").selectOption({ label: name });
      await p.getByText(/0 of 5 complete/).waitFor();
      assert.equal(await p.locator(".practice label").count(), 5);
    }
    await p.getByText("Find a mentor").click();
    await p.waitForSelector(".people");
    assert.equal(await p.locator(".people article").count(), 2);
    await combo("Language").selectOption("Hindi");
    await combo("Meeting format").selectOption("Audio");
    await p.getByText(/No matches. Try a different language/).waitFor();
    await p.getByText("Clear filters").click();
    await check("mentors" + width);
    await combo("Meeting format").selectOption("Text chat");
    await p.getByLabel("Request session with Meera Shah").click();
    await combo("Session language").selectOption("Hindi");
    await combo("Session goal").selectOption("Review my project");
    await check("session" + width);
    await p.getByText("Save demo request").click();
    await p.getByText(/Hindi · Text chat/).waitFor();
    await p.reload();
    await p.getByText("My sessions (1)").click();
    await p.getByText("Simulate completion").click();
    await combo("Practice feedback").selectOption("Helpful");
    await check("feedback" + width);
    await p.getByText("Remove record").click();
    await p.getByRole("button", { name: "Discover mentors" }).click();
    await p.getByLabel("Request session with Meera Shah").click();
    await p.getByText("Save demo request").click();
    await p.getByText("Cancel request").click();
    await p.getByText(/No sessions saved/).waitFor();
    await p.goto(url + "ai");
    await p.getByText("Kanpur mein wheelchair aur scheme").click();
    await p.getByText("Folding wheelchair · Kanpur").waitFor();
    await p.getByText("Government schemes", { exact: true }).last().waitFor();
    await check("support" + width);
    await p.locator(".support").getByText("हिन्दी", { exact: true }).click();
    await p.getByText("लखनऊ में छड़ी").click();
    await p.getByText("White cane · Lucknow").waitFor();
    await check("hindi" + width);
    await p.getByText("White cane · Lucknow").click();
    await p.waitForSelector(".inventory article");
    assert.equal(await p.locator(".inventory article").count(), 1);
    await p.goto(url + "ai");
    await p.locator(".support textarea").fill("मुझे नौकरी चाहिए");
    await p.getByText("Find matches").click();
    await p.getByText("Imported jobs", { exact: true }).click();
    await p.waitForSelector(".opportunities");
    assert.equal(await p.locator(".job").count(), importedCount);
    await p.goto(url + "events");
    await p.waitForSelector(".eventGrid article");
    assert.equal(await p.locator(".eventGrid article").count(), 10);
    await combo("Event type").selectOption("Equipment camp");
    await check("events" + width);
    await combo("City").selectOption("Lucknow");
    await p.getByText("Save event", { exact: true }).click();
    await p.reload();
    await p.getByText("Saved only (1)").click();
    assert.equal(await p.locator(".eventGrid article").count(), 1);
    await p.getByText("Cedar Aid Centre").click();
    await p.waitForSelector("#place-6:focus");
    await combo("City").selectOption("Kanpur");
    await p.waitForSelector("#place-0");
    await check("places" + width);
    await combo("Place type").selectOption("Hospital");
    await combo("Venue access").selectOption("Lift");
    assert.equal(await p.locator(".sketch button").count(), 1);
    await p.locator(".sketch button").focus();
    await p.keyboard.press("Enter");
    await p.waitForSelector("#place-1:focus");
    await p.getByText("Review access", { exact: true }).click();
    await combo("Lift").selectOption("Blocked or missing");
    await check("review" + width);
    await p.getByText("Save review").click();
    await p.goto(url + "map");
    await p.getByText("Lift — Blocked or missing").waitFor();
    await p.getByText("Remove review").click();
    await p.goto(url + "events");
    await p.getByText("Remove bookmark").click();
    await p.getByText("Saved only (0)").click();
    await p.getByText(/No matches. Clear filters/).waitFor();
    await p.evaluate(() => localStorage.removeItem("abiliti360.learning.v1"));
  }
  await p.clock.setFixedTime(new Date("2026-12-13T10:00:00+05:30"));
  await p.goto(url + "jobs");
  const type = p.getByRole("combobox", { name: "Source type" });
  await type.selectOption("PwBD reservation");
  assert.equal(await p.locator(".job").count(), 1);
  await p.getByText("Assistant Legislative Counsel", { exact: true }).waitFor();
  await type.selectOption("Upcoming deadlines");
  assert.equal(await p.locator(".job").count(), 3);
  await p
    .getByRole("button", { name: "Save · Assistant Legislative Counsel" })
    .click();
  await p.goto(url + "opportunities");
  await p
    .getByLabel("Search opportunities")
    .fill("Assistant Legislative Counsel");
  const mark = p.getByRole("button", {
    name: "Saved · Assistant Legislative Counsel",
  });
  assert.equal(await mark.getAttribute("aria-pressed"), "true");
  await p.goto(url + "saved");
  await p.waitForSelector(".accountView article");
  assert.equal(await p.locator(".accountView article").count(), 1);
  await p.clock.setFixedTime(new Date("2027-01-01T17:59:00+05:30"));
  await p.goto(url + "notifications");
  await p.getByText(/Today · Apply by/).waitFor();
  await p.clock.setFixedTime(new Date("2027-01-01T18:00:00+05:30"));
  await p.reload();
  await p.getByText(/Past · Deadline passed/).waitFor();
  await p.goto(url + "jobs");
  await type.selectOption("Upcoming deadlines");
  await p.getByText(/No matches. Try a different keyword/).waitFor();
  await type.selectOption("Past deadlines");
  assert.equal(await p.locator(".job").count(), 3);
  assert.equal(await p.locator(".job button").count(), 0);
  await p.goto(url + "schemes");
  await p.waitForSelector(".guide");
  assert.equal(await p.locator(".guide").count(), 13);
  for (const card of await p.locator(".guide").all()) {
    await card.locator("summary").click();
    assert.equal(await card.locator("time").count(), 1);
    assert.ok((await card.locator("li").count()) >= 2);
    const links = await card
      .locator("a")
      .evaluateAll((as) => as.map((a) => a.href));
    assert.ok(links.length >= 2);
    for (const href of links)
      assert.match(href, /^https:\/\/[a-z0-9.-]+\.(gov\.in|nic\.in|ac\.in)\//);
  }
  await p.getByRole("searchbox").fill("पेंशन");
  await p.getByRole("heading", { name: "UP Divyang pension" }).waitFor();
  assert.equal(await p.locator(".guide").count(), 1);
  await p.getByRole("searchbox").fill("adip");
  await p.locator(".caution").waitFor();
  await p.getByText("Clear filters").click();
  await p.getByRole("combobox", { name: "Topic" }).selectOption("Pension");
  assert.equal(await p.locator(".guide").count(), 1);
  const click = async (name) =>
    p.getByText(name, { exact: true }).first().click();
  const visible = async (name) =>
    p.getByText(name, { exact: true }).first().waitFor();
  await p.setViewportSize({ width: 1440, height: 970 });
  await p.goto(url + "equipment");
  await p.getByRole("searchbox").fill("missing");
  await click("Ask the community");
  await visible("Ask about equipment");
  assert.equal(await p.getByLabel("Show my city").isChecked(), false);
  await p
    .getByLabel("Details")
    .fill("Please compare a weekend loan with rental options.");
  await p.getByLabel("Show my city").check();
  await click("Save help request");
  await click("Simulate invite");
  await p.reload();
  await visible("Demo invitation to Neha");
  await click("Hide city");
  await visible("City hidden. Local matching is off.");
  assert.equal(await p.getByText("Demo invitation to Neha").count(), 0);
  await click("Mark resolved");
  await visible("Resolved");
  await click("Delete post");
  await click("Ask a question");
  await p.getByLabel("Your question").fill("Can I try the demo?");
  await p.getByLabel("Details").fill("test@example.org");
  await click("Post question");
  await p.getByRole("alert").waitFor();
  await p.getByLabel("Details").fill("I need help navigating the app.");
  await click("Post question");
  await click("Add a reply");
  await p.getByLabel("Your reply").first().fill("Open the community menu.");
  await click("Post reply");
  await visible("Open the community menu.");
  await click("Delete post");
  await click("Mark helpful");
  await visible("Helpful · 1");
  await click("Block Riya");
  await click("Moderation");
  await click("Unblock Riya");
  await p.keyboard.press("Escape");
  await click("Report");
  await click("Hide post");
  await click("Moderation");
  await click("Restore post");
  await p.keyboard.press("Escape");
  await click("Find volunteers");
  await click("Become a volunteer");
  await p.getByLabel("Include my city").check();
  await click("Save volunteer profile");
  await visible("Your demo profile");
  await p
    .getByRole("combobox", { name: "Volunteer location" })
    .selectOption("Lucknow");
  assert.equal(await p.locator(".community article").count(), 2);
  await p.goto(url + "community");
  await p.waitForSelector(".demoPerson");
  assert.equal(await p.locator(".demoPerson").count(), 8);
  assert.match(await p.locator(".demoPeopleNotice").innerText(), /fictional personas, not registered or verified users/);
  await p.getByLabel("Profile type").selectOption("volunteer");
  assert.equal(await p.locator(".demoPerson").count(), 4);
  await p.getByLabel("Profile type").selectOption("member");
  assert.equal(await p.locator(".demoPerson").count(), 4);
  await p.getByRole("button", {name: /Explore sample profiles/}).click();
  assert.equal(await p.locator(".demoPerson").count(), 0);
  await click("Offer help");
  await visible("Withdraw offer");
  await click("Withdraw offer");
  await click("Moderation");
  await click("Reset community demo");
  await click("Confirm reset");
  await visible("Demo restored.");
  const routes = await p
    .locator("aside a")
    .evaluateAll((links) => links.map((a) => [a.href, a.textContent]));
  assert.equal(routes.length, 33);
  for (const [href, title] of routes) {
    await p.goto(href);
    await p.waitForSelector("h1");
    if (!href.endsWith("dashboard"))
      assert.equal(await p.locator("h1").textContent(), title);
  }
  await p.goto(url + "missing");
  await p.getByText("Page not found").waitFor();
  console.log(
    "Checked",
    routes.length,
    "routes, 404, preferences, mobile navigation and marketplace requests and community flows and resource filters and career tracking, deadlines and learning, mentorship and opportunity review and personal dashboard and 180 axe scans",
    JSON.stringify(errors),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}

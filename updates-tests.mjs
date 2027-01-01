import assert from "node:assert/strict";

import { chromium } from "playwright-core";
import { createServer } from "vite";
const url = "https://testonly.execute-api.us-east-1.amazonaws.com/caregivers";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4241, strictPort: true },
  define: {
    "import.meta.env.VITE_STAFF_API": JSON.stringify(new URL(url).origin),
    "import.meta.env.VITE_PLATFORM_API": JSON.stringify(
      url.replace("caregivers", "platform"),
    ),
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_CARE_API": JSON.stringify(url),
    "import.meta.env.VITE_RENTAL_API": JSON.stringify(
      url.replace("caregivers", "rentals"),
    ),
    "import.meta.env.VITE_ORG_API": JSON.stringify(
      url.replace("caregivers", "organizations"),
    ),
    "import.meta.env.VITE_COMMUNITY_API": JSON.stringify(
      "https://testonly.appsync-api.us-east-1.amazonaws.com/graphql",
    ),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
let complete = false,
  fail = false;
const errors = [],
  actions = [];
const practiceRecords = new Map();
const feedback = new Map();
let unavailable = false,
  failRemoval = true,
  deleteCount = 0;
async function actor(sub, width) {
  let linked = false,
    visible = false;
  const p = await browser.newPage({ viewport: { width, height: 880 } });
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  const now = Math.floor(Date.now() / 1000);
  const token = (token_use) =>
    "e30." +
    Buffer.from(
      JSON.stringify({
        sub,
        username: sub,
        "cognito:username": sub,
        token_use,
        "cognito:groups": sub === "staff" ? ["Moderator"] : [],
        iat: now,
        exp: now + 600,
      }),
    ).toString("base64url") +
    ".test";
  await p.addInitScript(() => {
    window.Notification = {
      permission: "granted",
      requestPermission: async () => window.Notification.permission,
    };
    window.PushManager = class {};
    let subscription;
    const reg = {
      showNotification: async (title, options) => {
        window.lastTest = { title, ...options };
      },
      pushManager: {
        getSubscription: async () => subscription,
        subscribe: async () =>
          (subscription = {
            endpoint: "https://fcm.googleapis.com/fcm/send/sample",
            unsubscribe: async () => {
              subscription = null;
              return true;
            },
          }),
      },
    };
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        getRegistration: async () => reg,
        register: async () => reg,
        ready: Promise.resolve(reg),
      },
    });
  });
  await p.route("**/*", async (route) => {
    if (route.request().url() === "https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index") {
      assert.equal(route.request().method(), "GET");
      assert.equal(route.request().headers().authorization, undefined);
      return route.fulfill({json: {}});
    }
    const r = route.request();
    if (r.url().startsWith(base)) return route.continue();

    if (r.url() === new URL(url).origin + "/staff")
      return route.fulfill({
        status: sub === "staff" ? 200 : 403,
        json: { role: "Moderator" },
      });
    if (r.url() === url.replace("caregivers", "platform")) {
      const data = r.postDataJSON();
      assert.match(r.headers().authorization, /^Bearer /);
      if (data.action.startsWith("feedback")) {
        if (data.action === "feedbackSave")
          feedback.set(data.type, { ...data, updated: now });
        if (data.action === "feedbackRemove") feedback.delete(data.type);
        return route.fulfill({
          json:
            data.action === "feedbackSave"
              ? feedback.get(data.type)
              : { items: [...feedback.values()] },
        });
      }
      if (data.action === "trustRemove")
        return route.fulfill({ status: failRemoval ? 503 : 200, json: {} });
      if (data.action === "trustFinish") {
        assert.equal(data.state, "teststate");
        assert.equal(data.code, "mockcode");
        linked = true;
        return route.fulfill({ json: {} });
      }
      if (data.action === "trustStatus")
        return route.fulfill({
          json: {
            enabled: true,
            linked,
            visible,
            expires: linked ? now + 900 : null,
          },
        });
      if (data.action === "trustShare") {
        visible = data.visible;
        return route.fulfill({ json: {} });
      }
      if (data.action === "trustBadges")
        return route.fulfill({
          json: { badges: visible ? { p: now + 900, preply: now + 900 } : {} },
        });
      if (data.action === "practiceDelete") {
        practiceRecords.delete(sub);
        return route.fulfill({ json: {} });
      }
      if (data.action === "practiceGet")
        return route.fulfill({
          json: practiceRecords.get(sub) || { revision: null },
        });
      if (data.action === "practiceSave") {
        if (unavailable) return route.fulfill({ status: 503, json: {} });
        const old = practiceRecords.get(sub);
        if ((old?.revision ?? null) !== data.revision)
          return route.fulfill({ status: 409, json: {} });
        const revision = String(Number(old?.revision || 0) + 1);
        practiceRecords.set(sub, { data: data.data, revision });
        return route.fulfill({ json: { revision } });
      }
      if (data.action === "testPush") {
        assert.equal(
          data.endpoint,
          "https://fcm.googleapis.com/fcm/send/sample",
        );
        actions.push(data.action);
        return route.fulfill({ json: { accepted: true } });
      }
      if (data.action === "identityStatus" || data.action === "identityRemove")
        return route.fulfill({ json: { verified: false } });
      if (data.action === "identityApprove") {
        assert.equal(sub, "staff");
        assert.deepEqual(data, {
          action: "identityApprove",
          checked: true,
          code: "aabbccddeeff0011",
          until: "2027-12-01",
        });
        return route.fulfill({
          json: { verified: true, expires: now + 10000 },
        });
      }
      if (data.action === "identityStart") {
        assert.deepEqual(data, { action: "identityStart", consent: true });
        return route.fulfill({
          json: { code: "aabbccddeeff0011", expires: now + 600 },
        });
      }
      if (data.action === "stats")
        return route.fulfill({
          json: {
            time: now,
            totals: { help: 4, tasks: 7, replies: 2, returned: 3 },
          },
        });
      if (data.action === "key")
        return route.fulfill({ json: { key: "BAAA" } });
      assert.equal(data.endpoint, "https://fcm.googleapis.com/fcm/send/sample");
      actions.push(data.action);
      return route.fulfill({ json: {} });
    }
    if (r.url() === url)
      return route.fulfill({
        json: {
          today: "2026-12-18",
          boards: [
            {
              label: "abc",
              state: "Active",
              tasks: [
                {
                  key: "x",
                  title: "Plan transport",
                  due: "2026-12-18",
                  done: complete,
                },
              ],
            },
          ],
        },
      });
    if (r.url().endsWith("/rentals"))
      return route.fulfill({
        json: {
          items: [
            {
              title: "Walker",
              mine: false,
              bookings: [
                {
                  id: "b",
                  state: "Collected",
                  start: "2020-01-01",
                  end: "2020-01-02",
                },
              ],
            },
          ],
        },
      });
    if (r.url().endsWith("/organizations"))
      return route.fulfill({
        status: fail ? 503 : 200,
        json: {
          rows: [
            {
              mine: true,
              id: "o",
              name: "My NGO",
              status: "Approved",
              listings: [],
            },
            { mine: false, id: "other", name: "Other NGO", listings: [] },
          ],
        },
      });
    if (r.url().endsWith("/graphql")) {
      const { query, variables } = r.postDataJSON();
      const items =
        variables.kind === "Post"
          ? [
              {
                id: "p",
                created: "2026-12-18",
                kind: "Post",
                data: '{"title":"Accessible route?"}',
                state: "published",
              },
            ]
          : query.includes("shared(")
            ? ["p", "someone"].map((postId) => ({
                kind: "Comment",
                id: postId + "reply",
                state: "published",
                created: "2026-12-18",
                data: JSON.stringify({ postId }),
              }))
            : [];
      return route.fulfill({
        json: { data: { result: { items, nextToken: null } } },
      });
    }
    if (new URL(r.url()).hostname !== "cognito-idp.us-east-1.amazonaws.com") {
      errors.push("Unexpected remote request");
      return route.abort();
    }
    const op = r.headers()["x-amz-target"]?.split(".").pop();
    if (op === "DeleteUser") deleteCount++;
    const json =
      op === "InitiateAuth"
        ? {
            AuthenticationResult: {
              AccessToken: token("access"),
              IdToken: token("id"),
              RefreshToken: "mock",
              ExpiresIn: 600,
            },
          }
        : {
            Username: sub,
            UserAttributes: [
              { Name: "email", Value: sub + "@example.invalid" },
              { Name: "email_verified", Value: "true" },
            ],
          };
    return route.fulfill({ json });
  });
  const field = (name, value) =>
    p.getByLabel(name, { exact: true }).fill(value);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const show = (name) => p.getByText(name, { exact: true }).first().waitFor();
  await p.goto(base + "account");
  await field("Email", sub + "@example.invalid");
  await field("Password", "Only-For-Tests!123");
  await click("Sign in");
  await p.waitForURL(base);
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
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
  };
  return { p, field, click, show, check };
}
try {
  const { p, show, click, check } = await actor("reader", 320);
  await show("Not verified");
  assert(
    await p.getByRole("button", { name: "Create review code" }).isDisabled(),
  );
  await p.getByLabel(/I consent to the check/).check();
  await click("Create review code");
  await show("aabb ccdd eeff 0011");
  await check();
  await click("Remove status or cancel code");
  await show("Not verified");
  await p.goto(base + "profile");
  await show("Profile verification");
  assert(
    await p
      .getByRole("button", { name: "Verify with DigiLocker" })
      .isDisabled(),
  );
  await p.evaluate(() =>
    sessionStorage.setItem("abiliti360.locker.state", "teststate"),
  );
  await p.goto(base + "profile?state=teststate&code=mockcode");
  await show("DigiLocker account verified");
  assert(!p.url().includes("mockcode"));
  await click("Show my community badge");
  await show("Hide community badge");
  await check();
  await p.goto(base + "community");
  await show("Verified member");
  assert.equal(
    await p.getByText("Verified member", { exact: true }).count(),
    2,
  );
  await p.goto(base + "profile");
  await click("Hide community badge");
  await show("Show my community badge");
  await p.goto(base + "community");
  await show("Accessible route?");
  assert.equal(
    await p.getByText("Verified member", { exact: true }).count(),
    0,
  );
  await p.goto(base + "dashboard");
  await show("2 priority updates");
  await click("Start fresh on my account");
  await show("Saved to your account");
  await check();
  await p.goto(base + "academy");
  const first = p.getByRole("checkbox", { name: /Mark complete Greetings/ });
  await first.check();
  await show("Saved to your account");
  assert.deepEqual(practiceRecords.get("reader").data.done, [0]);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("abiliti360.practice.v1")),
    null,
  );
  const second = await actor("reader", 390);
  await second.p.goto(base + "dashboard");
  await second.show("Lessons · 1/6");
  await second.p.goto(base + "academy");
  await second.p
    .getByRole("checkbox", { name: /Mark complete ISL alphabet/ })
    .check();
  await second.show("Saved to your account");
  await first.uncheck();
  await p.getByText(/Another device changed/).waitFor();
  await click("Discard unsaved edits and reload");
  await show("Saved to your account");
  assert(await first.isChecked());
  unavailable = true;
  await first.uncheck();
  await p.getByText(/Progress could not sync/).waitFor();
  unavailable = false;
  await click("Retry sync");
  await show("Saved to your account");
  assert.deepEqual(practiceRecords.get("reader").data.done, [1]);
  await second.p.close();
  await p.goto(base + "dashboard");
  await show("Saved to your account");
  await click("Reset lesson and game progress");
  await click("Delete account copy and stop sync");
  await show("Start fresh on my account");
  assert(!practiceRecords.has("reader"));
  await click("Start fresh on my account");
  await show("Saved to your account");
  await show("2 priority updates");
  await p.getByText("Review priority updates").click();
  await show("Plan transport");
  await show("Walker");
  await click("Enable background alerts");
  await click("Test on this device");
  await p.getByText(/Local test requested/).waitFor();
  assert.deepEqual(await p.evaluate(() => window.lastTest), {
    title: "Abiliti360",
    body: "Test notification from this device.",
    tag: "abiliti360-test",
    icon: "/favicon.ico",
  });
  await check();
  await click("Send test from AWS");
  await p.getByText(/Push service accepted the test/).waitFor();
  await click("Turn off alerts");
  await show("Enable background alerts");
  assert.equal(await p.getByText("Test on this device").count(), 0);
  await p.evaluate(() => (window.Notification.permission = "denied"));
  await click("Enable background alerts");
  await show("Allow notifications in browser settings first.");
  assert.deepEqual(actions, ["subscribe", "testPush", "unsubscribe"]);
  await check();
  await p.getByLabel("Show updates").selectOption("All");
  await show("New reply to Accessible route?");
  assert.equal(await p.locator(".inbox article").count(), 5);
  assert.equal(await p.getByRole("link", {name:/Open Equipment · Walker/}).getAttribute("href"),
    "/equipment?view=requests#rent-booking-b");
  await p
    .getByRole("article")
    .filter({ hasText: "Plan transport" })
    .getByText("Mark as read")
    .click();
  await show("Marked read.");
  await p.clock.install();
  await p.reload();
  await show("Mark as unread");
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.getByLabel("View notifications, 4 unread").waitFor();
  complete = true;
  fail = true;
  await p.clock.fastForward(121000);
  await p.getByText(/Could not load Organizations/).waitFor();
  await p.getByLabel("Show updates").selectOption("All");
  await p.getByText(/abc · Complete/).waitFor();
  await check();
  fail = false;
  await click("Refresh updates");
  await show("My NGO");
  await click("Mark other updates read");
  await p.getByLabel("View notifications, 0 unread").waitFor();
  assert(
    !(await p.evaluate(() =>
      JSON.stringify(localStorage).includes("Plan transport"),
    )),
  );
  await p.goto(base + "impact");
  await p.locator(".metrics").first().getByText("7", { exact: true }).waitFor();
  assert.equal(
    await p
      .locator(".metrics a[href='/caregivers'] strong")
      .last()
      .textContent(),
    "1",
  );
  assert.equal(
    await p
      .locator(".metrics a[href='/volunteers'] strong")
      .last()
      .textContent(),
    "Unavailable",
  );
  await check();
  await p.evaluate(() => localStorage.setItem("abiliti360.language", "hi"));
  await p.goto(base + "notifications");
  await show("सूचनाएँ चालू करें");
  await show("सूचनाएँ फिर जाँचें");
  await p.getByLabel("सूचनाएँ दिखाएँ").selectOption({ label: "अपठित" });
  assert.equal(await p.getByLabel("सूचनाएँ दिखाएँ").inputValue(), "Unread");
  await check();
  await p.evaluate(() => localStorage.removeItem("abiliti360.language"));
  await p.goto(base);
  await p.getByRole("link", { name: "Account", exact: true }).waitFor();
  await p.getByLabel("Your suggestion").fill("More jobs in Kanpur");
  await click("Send feedback");
  await show("Thank you. Your feedback has been saved privately.");
  await click("Review");
  await p.getByLabel("4 out of 5").check();
  await p.getByLabel("Your review").fill("Clear steps for new users");
  await click("Send feedback");
  await show("Thank you. Your feedback has been saved privately.");
  await p.reload();
  await click("Review");
  await p.getByRole("button", { name: "Update feedback" }).waitFor();
  assert(await p.getByLabel("4 out of 5").isChecked());
  await p.getByLabel("Your review").fill("Easy to find jobs");
  await click("Update feedback");
  await show("Thank you. Your feedback has been saved privately.");
  await check();
  await click("Remove feedback");
  await show("Feedback removed.");
  const mod = await actor("staff", 390);
  await mod.p.goto(base + "dashboard");
  await mod.show("Lessons · 0/6");
  await mod.show("Start fresh on my account");
  await mod.p.goto(base + "staff");
  await mod.click("View latest feedback");
  await mod.show("More jobs in Kanpur");
  await mod.field("Member’s Abiliti360 review code", "aabb ccdd eeff 0011");
  await mod.field(
    "Valid through (up to one year for permanent cards)",
    "2027-12-01",
  );
  assert(
    await mod.p
      .getByRole("button", { name: "Confirm in-person review" })
      .isDisabled(),
  );
  await mod.p.getByLabel(/I checked the holder/).check();
  await mod.click("Confirm in-person review");
  await mod.p.getByText(/Staff verified until/).waitFor();
  await mod.check();
  const testAccount = await actor("cleanup", 320);
  await testAccount.click("Delete account");
  await testAccount.field("Type DELETE to confirm", "DELETE");
  await testAccount.click("Permanently delete account");
  await testAccount.p.getByText(/Deletion stopped before/).waitFor();
  assert.equal(deleteCount, 0);
  await testAccount.check();
  failRemoval = false;
  await testAccount.field("Type DELETE to confirm", "DELETE");
  await testAccount.click("Permanently delete account");
  await testAccount.p.getByText(/Your account was deleted/).waitFor();
  assert.equal(deleteCount, 1);
  assert.deepEqual(errors, []);
  console.log(
    "Priority, community replies, task changes, read persistence, partial failure and axe checks passed",
  );
} finally {
  await browser.close();
  await server.close();
}

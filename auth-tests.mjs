import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "vite";
import { chromium } from "playwright-core";
import { readProfile } from "./src/auth/profile.ts";

assert.equal(readProfile("bad"), null);
assert.equal(readProfile('{"nickname":"  "}'), null);
const profile = readProfile(
  '{"nickname":" Guest ","role":"Administrator","reading":"bad","reminders":"yes"}',
);
assert.equal(profile.nickname, "Guest");
assert(!("role" in profile));
assert.equal(profile.reminders, false);
assert.equal(profile.reading, "Use this device’s settings");

// Exercise the exact inline Lambda locally with fake SDK responses.
const template = readFileSync("infrastructure/accounts.yaml", "utf8");
// Cognito reserves "profile" as a standard attribute. Keep the custom
// attribute distinct and make both the template and SDK use the same name.
assert.match(template, /- Name: memberProfile\s/);
assert.match(template, /ReadAttributes: .*'custom:memberProfile'/);
assert.match(template, /WriteAttributes: .*'custom:memberProfile'/);
assert.doesNotMatch(template, /'custom:profile'/);
const handlerSource = template
  .split("ZipFile: |\n")[1]
  .split("\n  Integration:")[0];
let groups = [],
  verified = "true",
  revoked = false;
class Command {
  constructor(args) {
    this.input = args;
  }
}
class Client {
  async send(command) {
    if (revoked)
      throw Object.assign(new Error(), { name: "NotAuthorizedException" });
    if (command.input.AccessToken)
      return {
        Username: "self",
        UserAttributes: [
          { Name: "email_verified", Value: verified },
          { Name: "sub", Value: "subject" },
        ],
      };
    assert.equal(command.input.Username, "self");
    return { Groups: groups.map((GroupName) => ({ GroupName })) };
  }
}
const lambda = {};
new Function("require", "exports", "process", handlerSource)(
  () => ({
    CognitoIdentityProviderClient: Client,
    GetUserCommand: Command,
    AdminListGroupsForUserCommand: Command,
  }),
  lambda,
  { env: { POOL: "local" } },
);
const access = (token_use = "access", sub = "subject") =>
  lambda.handler({
    headers: { authorization: "Bearer test" },
    requestContext: {
      authorizer: {
        jwt: {
          claims: { sub, token_use, "cognito:groups": ["Administrator"] },
        },
      },
    },
    body: '{"role":"Administrator"}',
  });
assert.equal((await lambda.handler({})).statusCode, 401);
assert.equal((await access("id")).statusCode, 401);
assert.equal((await access()).statusCode, 403);
groups = ["Employer", "Volunteer"];
assert.equal((await access()).statusCode, 403);
groups = ["Moderator"];
assert.equal(JSON.parse((await access()).body).role, "Moderator");
groups = ["Administrator"];
assert.equal(JSON.parse((await access()).body).role, "Administrator");
assert.equal((await access("access", "other")).statusCode, 403);
verified = "false";
assert.equal((await access()).statusCode, 403);
revoked = true;
assert.equal((await access()).statusCode, 401);
console.log("Profile validation and simulated staff authorization passed");

const server = await createServer({
  server: { host: "127.0.0.1", port: 4212, strictPort: true },
  define: {
    "import.meta.env.VITE_LOGIN_PROVIDERS": JSON.stringify(""),
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_NETWORK_API": JSON.stringify("https://testonly.execute-api.us-east-1.amazonaws.com/network"),
    "import.meta.env.VITE_COMMUNITY_API": JSON.stringify(
      "https://testonly.appsync-api.us-east-1.amazonaws.com/graphql",
    ),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_STAFF_API": JSON.stringify(
      "https://testonly.execute-api.us-east-1.amazonaws.com",
    ),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
const errors = [],
  calls = [];
try {
  const p = await b.newPage({ viewport: { width: 320, height: 840 } });
  p.setDefaultTimeout(7000);
  await p.clock.install();
  let staffStatus = 403;
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      !(staffStatus === 503 && m.text().includes("status of 503") && m.location().url.endsWith("/staff")) &&
      !/^Failed to load resource: the server responded with a status of (400|403)/.test(
        m.text(),
      )
    )
      errors.push(m.text());
  });
  const email = "guest@example.invalid";
  const now = Math.floor(Date.now() / 1000);
  const jwt = (token_use, expires = now + 600) =>
    "e30." +
    Buffer.from(
      JSON.stringify({
        sub: "subject",
        "cognito:groups": ["Moderator"],
        username: "self",
        "cognito:username": "self",
        token_use,
        iat: now,
        exp: expires,
      }),
    ).toString("base64url") +
    ".test";
  let attributes = [
    { Name: "email", Value: email },
    { Name: "email_verified", Value: "true" },
  ];
  const failures = ["InvalidPasswordException", "CodeDeliveryFailureException"];
  const entries = [];
  let serial = 0;
  let incompleteProfile = false;
  let failCommunity = false;
  let followed = [];
  await p.route("**/*", async (route) => {
    if (route.request().url() === "https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index") {
      assert.equal(route.request().method(), "GET");
      assert.equal(route.request().headers().authorization, undefined);
      return route.fulfill({json: {}});
    }
    const request = route.request();
    if (request.url().startsWith(base)) return route.continue();
    if (request.url() === "https://testonly.execute-api.us-east-1.amazonaws.com/network") {
      assert.equal(request.headers().authorization, "Bearer " + jwt("access"));
      const d = request.postDataJSON();
      if (d.action === "followGroup" && !followed.includes(d.group)) followed.push(d.group);
      if (d.action === "unfollowGroup") followed = followed.filter(g => g !== d.group);
      return route.fulfill({json:{savedGroups:followed, staff:true, now:new Date().toISOString(), profiles:[], requests:[], reports:[], updates:[]}});
    }
    if (
      request.url() ===
      "https://testonly.appsync-api.us-east-1.amazonaws.com/graphql"
    ) {
      assert.equal(request.headers().authorization, jwt("id"));
      if (failCommunity)
        return route.fulfill({
          status: 400,
          json: { errors: [{ message: "Test failure" }] },
        });
      const { query, variables: v } = request.postDataJSON();
      const op = query.match(/result:(\w+)/)[1];
      let result;
      if (op.startsWith("create")) {
        result = {
          id: String(++serial),
          kind: op.slice(6),
          state: "pending",
          created: new Date().toISOString(),
          data: JSON.stringify(v.data),
        };
        entries.push(result);
      } else if (op === "decide" || op === "removeMine") {
        result = entries.find((e) => e.id === v.id);
        if (op === "removeMine") entries.splice(entries.indexOf(result), 1);
        else result.state = v.approve ? "published" : "rejected";
      } else {
        result = {
          items: entries.filter(
            (e) =>
              e.kind === v.kind &&
              (op === "mine" ||
                e.state === (op === "queue" ? "pending" : "published")),
          ),
          nextToken: null,
        };
      }
      return route.fulfill({ json: { data: { result } } });
    }
    if (
      request.url() ===
      "https://testonly.execute-api.us-east-1.amazonaws.com/staff"
    )
      return route.fulfill({ status: staffStatus, json: staffStatus === 200 ? { role: "Moderator" } : {} });
    if (
      new URL(request.url()).hostname !== "cognito-idp.us-east-1.amazonaws.com"
    ) {
      errors.push("Unexpected remote request");
      return route.abort();
    }
    const op = request.headers()["x-amz-target"]?.split(".").pop();
    calls.push(op);
    let json = {};
    if (op === "SignUp") {
      const failure = failures.shift();
      if (failure)
        return route.fulfill({
          status: 400,
          json: { __type: failure, message: "Test only" },
        });
      await new Promise((resolve) => setTimeout(resolve, 350));
      json = { UserConfirmed: false, UserSub: "subject" };
    }
    if (
      op === "ConfirmSignUp" &&
      request.postDataJSON().ConfirmationCode === "000000"
    )
      return route.fulfill({
        status: 400,
        json: { __type: "CodeMismatchException", message: "Invalid test code" },
      });
    if (op === "ForgotPassword")
      json = {
        CodeDeliveryDetails: { DeliveryMedium: "EMAIL", Destination: "guest" },
      };
    if (op === "InitiateAuth") {
      assert.equal(request.postDataJSON().AuthFlow, "USER_SRP_AUTH");
      json = {
        AuthenticationResult: {
          AccessToken: jwt("access"),
          IdToken: jwt("id"),
          RefreshToken: "dummy",
          ExpiresIn: 600,
        },
      };
    }
    if (op === "GetTokensFromRefreshToken") {
      assert.equal(request.postDataJSON().RefreshToken, "dummy");
      json = {
        AuthenticationResult: {
          AccessToken: jwt("access"),
          IdToken: jwt("id"),
          ExpiresIn: 600,
        },
      };
    }
    if (op === "GetUser")
      json = {
        Username: "self",
        UserAttributes: incompleteProfile ? [] : attributes,
      };
    if (op === "UpdateUserAttributes")
      attributes = attributes.concat(request.postDataJSON().UserAttributes);
    await route.fulfill({ json });
  });
  const button = (name) => p.getByRole("button", { name, exact: true });
  const field = (name) => p.getByLabel(name, { exact: true });
  const click = async (name) => button(name).click();
  const check = async () => {
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        })
      ).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    assert.deepEqual(violations, []);
  };
  const password = "Test-Only!123456";
  async function login() {
    await field("Email").fill(email);
    await field("Password").fill(password);
    await click("Sign in");
    await p.waitForURL(base);
    await p.goto(base + "account");
    await button("Save profile").waitFor();
  }
  await p.goto(base + "dashboard");
  await p.getByText("On this device", { exact: true }).first().waitFor();
  assert(!(await p.locator("main").innerText()).includes("Member Example"));
  await p.goto(base + "account");
  await p.getByText(/Google sign-in is unavailable/).waitFor();
  assert.equal(
    await p
      .getByRole("button", { name: /Continue with (Google|DigiLocker)/ })
      .count(),
    0,
  );
  await button("Sign in").waitFor();
  await p.keyboard.press("Tab");
  assert.equal(
    await p.evaluate(() => document.activeElement.textContent),
    "Skip to content",
  );
  await p.keyboard.press("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.id), "main");
  await check();
  if (process.env.CAPTURE_AUTH)
    await p.screenshot({ path: "docs/account-mobile.png", fullPage: true });
  await button("Create account").focus();
  await p.keyboard.press("Enter");
  await field("Email").fill(email);
  await field("New password").fill(password);
  await click("Create account");
  assert(!calls.includes("SignUp"));
  await p.getByRole("checkbox").check();
  await field("New password").fill("TestOnly123456");
  await click("Create account");
  await p.getByText(/Add a symbol/).waitFor();
  assert(!calls.includes("SignUp"));
  await field("New password").fill(password);
  await click("Create account");
  await p.getByText(/Use at least 12 characters with an uppercase/).waitFor();
  await click("Create account");
  await p.getByText(/We could not send the email code/).waitFor();
  await check();
  await click("Create account");
  await p.getByText("Please wait…").waitFor();
  await field("Email code").fill("000000");
  await click("Verify email");
  await p.getByText("Check your code or request a new one.").waitFor();
  await field("Email code").fill("123456");
  await click("Verify email");
  await click("Forgot password?");
  await click("Send reset code");
  await field("Email code").fill("123456");
  await field("New password").fill(password);
  await click("Reset password");
  await login();
  await check();
  await field("Display name").fill("Member Example");
  await field("City").fill("Kanpur");
  await p.getByRole("combobox", { name: "Reading speed" }).selectOption("slow");
  await p.getByRole("combobox", { name: "Speech language" }).selectOption("hi");
  await p.getByLabel("Read typed search results aloud too").check();
  await click("Save profile");
  const confirmation = p.getByText("Profile saved.");
  await confirmation.waitFor();
  await p.waitForFunction(() =>
    Array.from(document.querySelectorAll("[role=status]")).some(
      (el) =>
        el.textContent === "Profile saved." &&
        el.getBoundingClientRect().bottom <= innerHeight &&
        el.getBoundingClientRect().top >= 0,
    ),
  );
  await click("हिन्दी इंटरफ़ेस");
  assert.equal(await field("दिखने वाला नाम").inputValue(), "Member Example");
  await p
    .getByRole("combobox", { name: "पढ़ने का पसंदीदा तरीका", exact: true })
    .selectOption({ label: "बड़े अक्षर" });
  await click("प्रोफ़ाइल सहेजें");
  await p.getByText("प्रोफ़ाइल सहेजी गई।").waitFor();
  await check();
  await click("English interface");
  assert.equal(
    await p
      .getByRole("combobox", { name: "Preferred reading mode", exact: true })
      .inputValue(),
    "Larger text",
  );
  await p.getByText("View my dashboard").click();
  await p.getByText("Welcome, Member Example!").waitFor();
  await p.getByText("Kanpur", { exact: true }).waitFor();
  incompleteProfile = true;
  await p.reload();
  await button("Retry profile").waitFor();
  assert(!(await p.locator("main").innerText()).includes("Member Example"));
  incompleteProfile = false;
  await click("Retry profile");
  await p.getByText("Welcome, Member Example!").waitFor();
  const signInsBeforeRefresh = calls.filter(
    (op) => op === "InitiateAuth",
  ).length;
  // Simulate access/ID token expiry while retaining the session refresh token.
  await p.evaluate(
    ({ access, id }) => {
      for (const key of Object.keys(sessionStorage)) {
        if (key.endsWith(".accessToken")) sessionStorage.setItem(key, access);
        if (key.endsWith(".idToken")) sessionStorage.setItem(key, id);
      }
    },
    { access: jwt("access", now - 60), id: jwt("id", now - 60) },
  );
  await p.reload();
  await p.getByText("Welcome, Member Example!").waitFor();
  assert(calls.includes("GetTokensFromRefreshToken"));
  assert.equal(
    calls.filter((op) => op === "InitiateAuth").length,
    signInsBeforeRefresh,
  );
  await check();
  await p.getByText("Device preferences", { exact: true }).click();
  await p.getByRole("heading", { name: "Member Example" }).waitFor();
  await p.getByRole("heading", { name: "Your profile", exact: true }).waitFor();
  await p.getByRole("heading", { name: "Device preferences", exact: true }).waitFor();
  await p.getByRole("link", { name: "Accessibility settings", exact: true }).waitFor();
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 840 });
    await check();
  }
  await p.setViewportSize({ width: 320, height: 840 });
  assert.equal(await p.getByLabel("Nickname").count(), 0);
  await click("Save device preferences");
  await p.getByText("Preferences saved on this device.").waitFor();
  assert(
    !(await p.evaluate(() =>
      JSON.stringify(localStorage).includes("Member Example"),
    )),
  );
  await check();
  await p.getByText("Edit profile", { exact: true }).click();
  await button("Sign out").waitFor();
  assert(attributes.some(({ Name }) => Name === "custom:memberProfile"));
  await p.reload();
  await button("Sign out").waitFor();
  assert.equal(
    await p.getByRole("combobox", { name: "Reading speed" }).inputValue(),
    "slow",
  );
  assert.equal(
    await p.getByRole("combobox", { name: "Speech language" }).inputValue(),
    "hi",
  );
  assert(await p.getByLabel("Read typed search results aloud too").isChecked());
  assert.equal(await field("City").inputValue(), "Kanpur");
  assert(
    !(await p.evaluate(() =>
      JSON.stringify(localStorage).includes("CognitoIdentityServiceProvider"),
    )),
  );
  await p.goto(base + "community");
  await p.getByText("Start the conversation").waitFor();
  const demoGallery = p.getByRole("button", { name: /Explore sample profiles/ });
  assert.equal(await demoGallery.getAttribute("aria-expanded"), "false");
  await demoGallery.click();
  assert.equal(await p.locator(".demoPerson").count(), 8);
  await p.getByText("Start the conversation").waitFor();
  await check();
  await demoGallery.click();
  await click("Ask a question");
  await field("Question").fill("Is there step-free access?");
  await field("Details").fill("Looking for a campus entrance.");
  await check();
  await click("Submit for review");
  await p.getByText("pending", { exact: true }).waitFor();
  await click("Review queue");
  await click("Approve");
  await click("Discussion");
  await click("Add a reply");
  await field("Your reply").fill("Use the north gate.");
  await click("Submit for review");
  await click("Review queue");
  await click("Approve");
  await click("Discussion");
  await p.getByText("Use the north gate.").waitFor();
  await click("Exam scribes Exam assistance");
  await p.locator("strong").filter({ hasText: "Topic: Exam scribes" }).waitFor();
  await click("Follow group");
  await click("Unfollow group");
  await click("Follow group");
  await p.reload();
  await p.getByRole("button", {name:"Topic: Exam scribes", exact:true}).waitFor();
  await click("Topic: Exam scribes");
  await click("Unfollow group");
  await p.getByText("Open a group and follow it to find it here next time.").waitFor();
  assert.equal(await p.getByRole("link", { name: "Request an exam scribe" }).getAttribute("href"), "/assistance?topic=Exam%20scribe");
  await click("All groups");
  await p.getByLabel("Group type").selectOption("topic");
  await field("Group name").fill("Campus accessibility");
  await click("Open group");
  await p.locator("strong").filter({ hasText: "Topic: Campus accessibility" }).waitFor();
  await click("All groups");
  await p.getByLabel("Group type").selectOption("city");
  await field("City").fill("Kanpur");
  await click("Open group");
  const auto = p.getByLabel("Auto-refresh group every minute");
  assert.equal(await auto.isChecked(), false);
  await auto.check();
  const groupPost = {
    id: "group-refresh-test",
    kind: "Post",
    state: "published",
    created: new Date().toISOString(),
    data: JSON.stringify({
      title: "New approved group question",
      body: "Test only",
      region: "City: Kanpur",
    }),
  };
  entries.push(groupPost);
  await p.clock.fastForward(61000);
  await p.getByText("New approved group question", { exact: true }).waitFor();
  await field("Search groups").fill("Kanpur");
  await p.getByRole("button", { name: "City: Kanpur · 1 post", exact: true }).waitFor();
  await field("Search groups").fill("no such group");
  await p.getByText("No matching groups in the loaded discussions.", { exact: false }).waitFor();
  await field("Search groups").fill("");
  await click("All groups");
  entries.splice(entries.indexOf(groupPost), 1);
  await click("Refresh");
  await p.getByText("Use the north gate.").waitFor();
  const search = p.getByLabel("Search loaded discussions");
  await search.fill("nonexistent");
  await p.getByText("No matching loaded items. Clear the search, topic or group filter, or load more results.").waitFor();
  await search.fill("");
  failCommunity = true;
  await click("Refresh");
  await p
    .getByRole("alert")
    .filter({ hasText: "Could not update discussions" })
    .waitFor();
  await p.getByText("Use the north gate.").waitFor();
  failCommunity = false;
  await click("Refresh");
  await p.getByText("Use the north gate.").waitFor();
  await check();
  await click("Report reply");
  await field("Reason for report").fill("Information has changed");
  await click("Send report");
  await click("Review queue");
  await click("Mark reviewed");
  await click("My posts & replies");
  await click("Groups");
  await p.getByRole("heading",{name:"Support groups"}).waitFor();
  await click("My posts & replies");
  await button("Remove").first().click();
  await click("Confirm removal");
  await p.getByText("Removed from your activity.").waitFor();
  assert.equal(entries.length, 2);
  await p.goto(base + "account");
  await p.getByText("Check staff access").click();
  await p.getByText("Staff access denied").waitFor();
  staffStatus = 200;
  await click("Refresh staff access");
  await p.getByText("Moderator access confirmed").waitFor();
  await p.getByRole("link", { name: "Open moderation dashboard" }).waitFor();
  staffStatus = 503;
  await click("Refresh staff access");
  await p.getByText("Could not complete this step. Check your details and connection, then try again.").waitFor();
  assert.equal(await p.getByRole("link", { name: "Open moderation dashboard" }).count(), 0);
  staffStatus = 403;
  await click("Refresh staff access");
  await p.getByText("Staff access denied").waitFor();
  await click("Sign out");
  await button("Sign in").waitFor();
  await p.goto(base + "dashboard");
  await p.getByText("On this device", { exact: true }).first().waitFor();
  assert(!(await p.locator("main").innerText()).includes("Member Example"));
  await p.goto(base + "account");
  await button("Sign in").waitFor();
  await p.setViewportSize({ width: 1280, height: 820 });
  await login();
  await check();
  await field("Display name").fill("Unsaved change");
  await click("Delete account");
  await field("Type DELETE to confirm").fill("DEL");
  assert(await button("Permanently delete account").isDisabled());
  await click("Cancel");
  assert.equal(await field("Display name").inputValue(), "Unsaved change");
  await click("Delete account");
  await check();
  await field("Type DELETE to confirm").fill("DELETE");
  await click("Permanently delete account");
  await p.getByText(/Your account was deleted/).waitFor();
  for (const op of [
    "SignUp",
    "ConfirmSignUp",
    "ForgotPassword",
    "ConfirmForgotPassword",
    "UpdateUserAttributes",
    "DeleteUser",
  ])
    assert(calls.includes(op), op);
  assert.deepEqual(errors, []);
  console.log(
    "Browser with mocked Cognito passed",
    calls.join(", "),
    "9 axe scans, no unexpected console errors",
  );
} catch (e) {
  for (const page of b.contexts().flatMap((c) => c.pages()))
    console.log(
      (await page.locator("main").innerText()).slice(0, 350),
      calls,
      errors,
    );
  throw e;
} finally {
  await b.close();
  await server.close();
}



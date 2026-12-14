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
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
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
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      !/^Failed to load resource: the server responded with a status of (400|403)/.test(
        m.text(),
      )
    )
      errors.push(m.text());
  });
  const email = "guest@example.invalid";
  const now = Math.floor(Date.now() / 1000);
  const jwt = (token_use) =>
    "e30." +
    Buffer.from(
      JSON.stringify({
        sub: "subject",
        username: "self",
        "cognito:username": "self",
        token_use,
        iat: now,
        exp: now + 600,
      }),
    ).toString("base64url") +
    ".test";
  let attributes = [
    { Name: "email", Value: email },
    { Name: "email_verified", Value: "true" },
  ];
  await p.route("**/*", async (route) => {
    const request = route.request();
    if (request.url().startsWith(base)) return route.continue();
    if (
      request.url() ===
      "https://testonly.execute-api.us-east-1.amazonaws.com/staff"
    )
      return route.fulfill({ status: 403, json: {} });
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
    if (op === "GetUser")
      json = { Username: "self", UserAttributes: attributes };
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
    await button("Save private profile").waitFor();
  }
  await p.goto(base + "account");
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
  await field("Display name").fill("Guest");
  await field("City").fill("Kanpur");
  await click("Save private profile");
  await p.getByText("Private profile saved.").waitFor();
  assert(attributes.some(({ Name }) => Name === "custom:memberProfile"));
  await p.reload();
  await button("Sign out").waitFor();
  assert.equal(await field("City").inputValue(), "Kanpur");
  assert(
    !(await p.evaluate(() =>
      JSON.stringify(localStorage).includes("CognitoIdentityServiceProvider"),
    )),
  );
  await p.getByText("Check staff access").click();
  await p.getByText("Staff access denied").waitFor();
  await click("Sign out");
  await button("Sign in").waitFor();
  await p.goto(base + "account");
  await button("Sign in").waitFor();
  await p.setViewportSize({ width: 1280, height: 820 });
  await login();
  await check();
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
    "5 axe scans, no unexpected console errors",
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

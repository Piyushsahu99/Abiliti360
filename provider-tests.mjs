import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const domain = "testonly.auth.us-east-1.amazoncognito.com";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4214, strictPort: true },
  define: {
    "import.meta.env.VITE_ASSISTANT_API": JSON.stringify(
      "https://abcdefghij.execute-api.us-east-1.amazonaws.com/assistant",
    ),
    "import.meta.env.VITE_COGNITO_POOL_ID":
      JSON.stringify("us-east-1_TestOnly"),
    "import.meta.env.VITE_COGNITO_CLIENT_ID": JSON.stringify("testonly"),
    "import.meta.env.VITE_COGNITO_DOMAIN": JSON.stringify(domain),
    "import.meta.env.VITE_LOGIN_PROVIDERS": JSON.stringify("Google,DigiLocker"),
  },
});
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox"],
});
function token(token_use) {
  const iat = Math.floor(Date.now() / 1000);
  return (
    "e30." +
    Buffer.from(
      JSON.stringify({
        sub: "member",
        email: "test@example.invalid",
        username: "self",
        "cognito:username": "self",
        token_use,
        iat,
        exp: iat + 600,
      }),
    ).toString("base64url") +
    ".test"
  );
}
try {
  for (const mode of ["Google", "DigiLocker", "denied", "badstate"]) {
    const p = await browser.newPage({ viewport: { width: 360, height: 820 } });
    p.setDefaultTimeout(8500);
    const provider = mode === "DigiLocker" ? mode : "Google";
    let exchanges = 0;
    await p.route("**/*", (r) => {
      const url = new URL(r.request().url());
      if (url.href.startsWith(base)) return r.continue();
      if (url.href.startsWith("https://" + domain + "/oauth2/authorize?")) {
        const q = url.searchParams;
        assert.equal(q.get("identity_provider"), provider);
        assert.equal(q.get("redirect_uri"), base + "account");
        assert.equal(q.get("response_type"), "code");
        assert.equal(q.get("code_challenge_method"), "S256");
        assert.ok(q.get("code_challenge") && q.get("state"));
        const params = new URLSearchParams({
          state: mode === "badstate" ? "invalid" : q.get("state"),
          ...(mode === "denied"
            ? { error: "access_denied", error_description: "Cancelled" }
            : { code: "ok" }),
        });
        return r.fulfill({
          status: 302,
          headers: { location: base + "account?" + params },
        });
      }
      if (url.href === "https://" + domain + "/oauth2/token") {
        exchanges++;
        const body = new URLSearchParams(r.request().postData());
        assert.ok(body.get("code_verifier"));
        assert.equal(body.get("grant_type"), "authorization_code");
        return r.fulfill({
          json: {
            access_token: token("access"),
            id_token: token("id"),
            refresh_token: "test",
            expires_in: 600,
            token_type: "Bearer",
          },
        });
      }
      if (url.hostname === "cognito-idp.us-east-1.amazonaws.com")
        return r.fulfill({
          json: {
            Username: "self",
            UserAttributes: [
              { Name: "email", Value: "test@example.invalid" },
              { Name: "email_verified", Value: "true" },
            ],
          },
        });
      return r.abort();
    });
    await p.goto(base + "account");
    await p.getByRole("button", { name: "Continue with " + provider }).click();
    await p
      .getByRole("button", { name: "Agree and continue to " + provider })
      .click();
    const success = mode === provider;
    await (
      success
        ? p.getByRole("button", { name: "Sign out", exact: true })
        : p.getByText(/Provider sign-in was cancelled/)
    ).waitFor();
    assert.equal(p.url(), base + "account");
    assert.equal(exchanges, success ? 1 : 0);
    console.log("Passed", mode);
    if (mode === "Google") {
      let calls = 0;
      await p.route(
        "https://abcdefghij.execute-api.us-east-1.amazonaws.com/assistant",
        (r) => {
          const body = r.request().postDataJSON();
          assert.deepEqual(Object.keys(body).sort(), ["lang", "topics"]);
          assert.ok(body.topics.includes("work"));
          assert.ok(r.request().headers().authorization);
          calls++;
          return r.fulfill(
            calls === 1
              ? { json: { answer: "Sample plan" } }
              : { status: 503, json: {} },
          );
        },
      );
      await p.addInitScript(() => {
        Object.defineProperty(window, "LanguageModel", {
          value: {
            availability: async () => "available",
            create: async () => ({
              prompt: async (text) =>
                text.includes("private-example") ? "leak" : "Local summary",
              destroy() {},
            }),
          },
          configurable: true,
        });
      });
      await p.goto(base + "ai");
      await p.locator("textarea").first().fill("jobs private-example");
      await p.getByRole("button", { name: "Find matches" }).click();
      await p.getByRole("button", { name: "Summarise on this device" }).click();
      await p.getByText("Local summary", { exact: true }).waitFor();
      assert.equal(calls, 0);
      for (const expected of [/Sample plan/, /Summary unavailable/]) {
        await p.locator("textarea").first().fill("jobs private-example");
        await p.getByRole("button", { name: "Find matches" }).click();
        await p.getByRole("button", { name: "Summarise with Gemini" }).click();
        await p.getByText(expected).waitFor();
      }
      assert.equal(calls, 2);
      console.log("Member summary and offline fallback passed");
    }
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}

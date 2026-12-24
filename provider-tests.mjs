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
    "import.meta.env.VITE_COGNITO_DOMAIN": JSON.stringify(
      "https://" + domain + "/",
    ),
    "import.meta.env.VITE_LOGIN_PROVIDERS": JSON.stringify(
      " google, DigiLocker ",
    ),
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
      // Public test responses captured from the deployed Lambda with test claims.
      const pairs = [
        [
          "Give one tip for learning Braille in ten words.",
          "Practice feeling the dots daily to build your touch sensitivity.",
        ],
        [
          "Isi tip ko Hindi mein batao",
          "स्पर्श की समझ बढ़ाने के लिए प्रतिदिन डॉट्स का अभ्यास करें।",
        ],
      ];
      let unblock;
      const slow = new Promise((resolve) => {
        unblock = resolve;
      });
      let calls = 0;
      const messages = [];
      await p.route(
        "https://abcdefghij.execute-api.us-east-1.amazonaws.com/assistant",
        (r) => {
          const body = r.request().postDataJSON();
          if (body.question) {
            assert.ok(r.request().headers().authorization);
            assert.deepEqual(Object.keys(body).sort(), [
              "adultConsent",
              "context",
              "lang",
              "question",
            ]);
            assert.equal(body.adultConsent, true);
            messages.push(body);
            const match = pairs.find(([q]) => q === body.question);
            if (match) return r.fulfill({ json: { answer: match[1] } });
            if (body.question === "slow")
              return slow.then(() =>
                r.fulfill({ json: { answer: "Late reply" } }),
              );
            return r.fulfill(
              body.question === "limit"
                ? { status: 429, json: {} }
                : { json: { answer: "Reply to " + body.question } },
            );
          }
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
        window.SpeechRecognition = class {
          start() {
            window.rec = this;
          }
          abort() {}
          stop() {}
        };
        window.SpeechSynthesisUtterance = class {
          constructor(text) {
            this.text = text;
          }
        };
        window.played = [];
        Object.defineProperty(window, "speechSynthesis", {
          value: {
            speak(item) {
              window.played.push({ text: item.text, lang: item.lang });
              window.utterance = item;
              item.onstart?.();
            },
            cancel() {},
          },
        });
        Object.defineProperty(window, "LanguageModel", {
          value: {
            availability: async () => "available",
            create: async () => ({
              prompt: async (text) => {
                if (text.includes("Conversation and latest question:")) {
                  const payload = JSON.parse(
                    text.split("Conversation and latest question:\n")[1],
                  );
                  if (payload.question === "delay")
                    return new Promise(() => {});
                  return (
                    "Remembered " +
                    payload.context.map((r) => r.question).join(" and ") +
                    " for " +
                    payload.question
                  );
                }
                return text.includes("private-example")
                  ? "leak"
                  : "Local summary";
              },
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
      await p.goto(base + "chat");
      await p.getByRole("button", { name: /On-device AI/ }).click();
      const ask = async (q) => {
        await p.locator("textarea").fill(q);
        await p.locator("textarea").press("Enter");
      };
      for (const q of ["one", "two", "three", "four"]) {
        await ask(q);
        await p.getByText(new RegExp(" for " + q + "$")).waitFor();
      }
      await p.getByText("Remembered two and three for four").waitFor();
      await ask("private@example.org");
      await p.getByText("Private details hidden").waitFor();
      await ask("delay");
      await p.getByRole("button", { name: "Cancel reply" }).click();
      await p.getByRole("button", { name: "Clear chat" }).click();
      await ask("reset");
      await p.getByText("Remembered for reset").waitFor();
      assert.equal(calls, 2);
      const button = (name) => p.getByRole("button", { name, exact: true });
      await button("Gemini chat").click();
      assert.equal(await p.locator("textarea").count(), 0);
      assert.equal(messages.length, 0);
      await button("Stay with local guides").click();
      await ask("Find a job");
      assert.equal(messages.length, 0);
      await button("Gemini chat").click();
      await button("I’m 18+ and agree to use Gemini").click();
      const voice = async (text) =>
        p.evaluate(
          (value) =>
            window.rec.onresult({ results: [[{ transcript: value }]] }),
          text,
        );
      const end = () => p.evaluate(() => window.utterance.onend());
      await p.locator(".aviCheck summary").click();
      await button("Start check").click();
      await voice("open jobs");
      await p.getByText(/Speech detected/).waitFor();
      await button("Start check").click();
      await voice("Hello");
      await end();
      await button("Yes, I heard Avi").click();
      await p.getByText(/Mic and speaker check complete/).waitFor();
      assert.equal(messages.length, 0);
      await button("Start hands-free").click();
      await voice(pairs[0][0]);
      await p.waitForFunction((t) => window.utterance?.text === t, pairs[0][1]);
      assert.equal(await p.evaluate(() => window.utterance.lang), "en-IN");
      await end();
      await button("Stop listening").waitFor();
      await voice("stop");
      await p.locator(".exBox .exRow").first().getByRole("button").click();
      await button("बोलकर पूछें").click();
      await voice(pairs[1][0]);
      await p.waitForFunction((t) => window.utterance?.text === t, pairs[1][1]);
      assert.equal(await p.evaluate(() => window.utterance.lang), "hi-IN");
      assert.deepEqual(messages[1].context, [
        { question: pairs[0][0], answer: pairs[0][1] },
      ]);
      assert.equal(messages[1].lang, "hi");
      await end();
      await p.locator(".exBox .exRow").first().getByRole("button").click();
      await p.getByLabel("Read typed replies aloud").check();
      await button("Ask by voice").click();
      await voice("slow");
      await button("Cancel reply").waitFor();
      await p.keyboard.press("Escape");
      unblock();
      await p.getByText("Late reply", { exact: true }).waitFor();
      assert.equal(
        await p.evaluate(() =>
          window.played.some((u) => u.text === "Late reply"),
        ),
        false,
      );
      await p.getByLabel("Read typed replies aloud").uncheck();
      await button("Clear chat").click();
      messages.length = 0;
      console.log(
        "Signed-in simulation: local mic isolation, bilingual Gemini speech, hands-free and delayed stop passed",
      );
      for (const q of ["Braille", "Example", "One more", "Practice"]) {
        await ask(q);
        await p.getByText("Reply to " + q, { exact: true }).waitFor();
      }
      assert.deepEqual(messages[0].context, []);
      assert.deepEqual(
        messages[3].context.map((x) => x.question),
        ["Example", "One more"],
      );
      await ask("private@example.org");
      await p.getByText("Private details hidden").waitFor();
      assert.equal(messages.length, 4);
      await button("Clear chat").click();
      await ask("limit");
      await p.getByText(/Daily limit reached/).waitFor();
      assert.deepEqual(messages.at(-1).context, []);
      await button("Local guides").click();
      await ask("Find a job");
      assert.equal(messages.length, 5);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      console.log(
        "Gemini opt-in, follow-up window, mode isolation, limits, private text and reset passed",
      );
      console.log(
        "Member summary, device context, reset, privacy and cancellation passed",
      );
    }
    if (mode === "denied") {
      await p.goto(base + "chat");
      await p.getByRole("button", { name: "Gemini chat" }).click();
      await p
        .getByRole("link", { name: "Sign in to use Gemini chat" })
        .waitFor();
    }
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}

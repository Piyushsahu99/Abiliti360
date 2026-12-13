import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { fork, execFileSync } from "node:child_process";
const root = "http://127.0.0.1:4200/";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "a360-browser-"));
const env = { ...process.env, A360_TEST_DB: join(dir, "test.sqlite") };
const child = fork("server/local.mjs", [], { env });
let browser;
try {
  await new Promise((resolve, reject) => {
    child.once("message", resolve);
    child.once("exit", () =>
      reject(Error("Sandbox failed to start. Free port 4200 and try again.")),
    );
    child.once("error", reject);
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--no-sandbox"],
  });
  const click = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  async function account(role) {
    const p = await browser.newPage();
    p.setDefaultTimeout(6000);
    await p.goto(root + "profile");
    if (role) {
      const key = execFileSync(process.execPath, ["server/local.mjs", role], {
        encoding: "utf8",
        env,
      })
        .trim()
        .split(" ")
        .pop();
      await p.getByLabel("Demo sign-in key").fill(key);
      await click(p, "Sign in");
    } else {
      await p.getByRole("checkbox").check();
      await click(p, "Create test account");
    }
    const text = await p.locator(".services strong").first().textContent();
    return { p, id: text.split(" ").pop() };
  }
  const a = await account(),
    b = await account();
  await a.p.goto(root + "caregivers");
  await a.p.getByLabel("Recipient member ID").fill(b.id);
  await a.p.getByRole("checkbox").check();
  await click(a.p, "Share event");
  await a.p.getByRole("button", { name: "Revoke access" }).waitFor();
  await b.p.goto(root + "caregivers");
  await b.p.getByText("From " + a.id, { exact: false }).waitFor();
  await click(a.p, "Revoke access");
  await a.p.getByText("No active shares.").waitFor();
  await click(b.p, "Refresh account");
  await b.p.getByText("No active shares.").waitFor();
  const org = await account("organization"),
    mod = await account("admin");
  await org.p.goto(root + "organizations");
  await click(org.p, "Submit for review");
  await org.p.getByText("Pending").waitFor();
  await mod.p.goto(root + "admin");
  await mod.p
    .getByRole("button", { name: "Approve", exact: true })
    .last()
    .click();
  await mod.p
    .getByRole("button", { name: "Withdraw", exact: true })
    .last()
    .waitFor();
  await a.p.goto(root + "profile");
  await a.p.getByText(/Mobility aid fitting camp/).waitFor();
  await mod.p
    .getByRole("button", { name: "Withdraw", exact: true })
    .last()
    .click();
  for (const { p } of [a, b]) {
    await p.goto(root + "profile");
    await p.getByRole("checkbox").check();
    await click(p, "Delete test account");
    await p.getByText("Account deleted.").waitFor();
  }
  assert.equal(
    (
      await a.p.request.post(root + "api/demo", { data: { action: "state" } })
    ).status(),
    403,
  );
  console.log("Sharing, revocation, notices, withdrawal and deletion passed.");
} finally {
  try {
    await browser?.close();
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const exit = once(child, "exit");
      child.kill();
      await exit;
    }
    rmSync(dir, { recursive: true, force: true });
  }
}

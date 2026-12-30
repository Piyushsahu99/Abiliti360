// Only these public support routes may resume after sign-in. Never accept an arbitrary URL.
const destinations = new Set(["/assistance", "/volunteers", "/community", "/map", "/travel", "/organizations"]);
const supportTopics = new Set(["Exam scribe", "Travel companion", "Digital access"]);
const key = "abiliti360.support-return.v1";

export function safeContinue(value: string | null): string {
  if (!value) return "/";
  const [path, search = ""] = value.split("?", 2);
  if (path === "/equipment") {
    if (search === "view=mine" || search === "source=second-life") return path + "?" + search;
    return path;
  }
  if (!destinations.has(path)) return "/";
  if (path !== "/assistance") return path;
  const input = new URLSearchParams(search);
  const clean = new URLSearchParams();
  const topic = input.get("topic") || "";
  const city = input.get("city") || "";
  if (supportTopics.has(topic)) clean.set("topic", topic);
  if (/^[\p{L}\p{M} .'-]{2,48}$/u.test(city)) clean.set("city", city);
  return path + (clean.size ? "?" + clean.toString() : "");
}

export function supportSignIn(path: string) {
  return "/account?" + new URLSearchParams({ next: safeContinue(path) }).toString();
}

// OAuth replaces the query string. Keep only the sanitized public intent, in this tab, briefly.
export function rememberProviderContinue(target: string) {
  try {
    window.sessionStorage.removeItem(key);
    const clean = safeContinue(target);
    if (clean !== "/") window.sessionStorage.setItem(key, JSON.stringify({target: clean, expires: Date.now() + 15 * 60_000}));
  } catch { /* Sign-in still works without browser storage. */ }
}
export function takeProviderContinue() {
  try {
    const raw = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
    if (raw) {
      const row = JSON.parse(raw);
      if (typeof row.target === "string" && Number.isFinite(row.expires) && row.expires > Date.now()) return safeContinue(row.target);
    }
  } catch { /* Fall back to home. */ }
  return "/";
}

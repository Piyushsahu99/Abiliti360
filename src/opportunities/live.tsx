import { useEffect, useState } from "react";
import { useLang } from "../language";
import { channels, fromBatches, type Batch } from "./data";
import { inclusiveSources, readInclusive } from "../hub/inclusive";
import type { Card } from "../hub/index";

const endpoint = "https://j98e57z9sg.execute-api.us-east-1.amazonaws.com/index";
const boards = {
  Twilio: "twilio",
  Razorpay: "razorpaysoftwareprivatelimited",
  Cloudflare: "cloudflare",
  HackerRank: "hackerrank",
};
const base = channels.filter((c) => !c.imported);
type Snapshot = { checked: number; items: Batch["items"] };
function parse(data: Record<string, Snapshot>) {
  const dates: string[] = [];
  const jobs: Record<string, Batch> = {};
  let directory;
  const inclusive: Card[] = [];
  const checkedInclusive: string[] = [];
  for (const name of ["DEPwD", ...Object.keys(boards), ...Object.keys(inclusiveSources)]) {
    const batch = data[name];
    if (
      !batch ||
      !Number.isSafeInteger(batch.checked) ||
      !Array.isArray(batch.items)
    )
      continue;
    const age = Date.now() - batch.checked * 1000;
    if (age < -300000 || age >= 72 * 3600000) continue;
    const date = new Date(batch.checked * 1000).toISOString().slice(0, 10);
    if (Object.hasOwn(inclusiveSources, name)) {
      const cards = readInclusive(name as keyof typeof inclusiveSources, batch.items, date, Date.now());
      // An explicit empty snapshot can retract a listing. Invalid rows cannot.
      if (batch.items.length && !cards.length) continue;
      inclusive.push(...cards);
      checkedInclusive.push(name);
      dates.push(name + " · " + date);
      continue;
    }
    const rows = batch.items
      .slice(0, 300)
      .filter(
        (x) =>
          x &&
          typeof x.title === "string" &&
          x.title.length <= 180 &&
          typeof x.url === "string",
      );
    if (name === "DEPwD") {
      const items = rows.filter((x) =>
        /^https:\/\/depwd\.gov\.in\/en\/[a-z0-9-]+\/$/.test(x.url),
      );
      if (!items.length) continue;
      directory = { date, items };
    } else {
      const prefix =
        "https://job-boards.greenhouse.io/" +
        boards[name as keyof typeof boards] +
        "/jobs/";
      const items = rows.filter(
        (x) =>
          x.url.startsWith(prefix) &&
          /^\d+$/.test(x.url.slice(prefix.length)) &&
          /^feed-[0-9a-f]{20}$/.test(x.id) &&
          typeof x.area === "string",
      );
      if (!items.length) continue;
      jobs[name] = { date, items };
    }
    dates.push(name + " · " + date);
  }
  const imported = fromBatches(jobs);
  return { directory, dates, imported, inclusive, checkedInclusive, channels: [...base, ...imported] };
}
const empty = parse({});
let pending: Promise<typeof empty> | undefined;
let until = 0;
function load() {
  if (!pending || Date.now() >= until) {
    until = Date.now() + 300000;
    pending = fetch(endpoint, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    })
      .then((r) => {
        if (!r.ok) throw Error("Index unavailable");
        return r.json();
      })
      .then(parse)
      .catch(() => {
        until = 0;
        return empty;
      });
  }
  return pending;
}
export function useIndex(active = true) {
  const [snapshot, set] = useState<typeof empty>();
  useEffect(() => {
    if (!active) return;
    let valid = true;
    const refresh = () => {
      if (!document.hidden)
        load().then((v) => {
          if (valid) set(v);
        });
    };
    const retry = () => refresh();
    window.addEventListener("online", retry);
    refresh();
    document.addEventListener("visibilitychange", refresh);
    const id = setInterval(refresh, 300000);
    return () => {
      valid = false;
      clearInterval(id);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active]);
  return { ...(snapshot ?? empty), loading: active && !snapshot };
}
export function IndexStatus({ index }: { index: ReturnType<typeof useIndex> }) {
  const { t } = useLang();
  return (
    <>
    <p role="status" aria-atomic="true">
      {index.loading ? t("Checking programme dates…","योजनाओं की तारीखें जाँच रहे हैं…")
        : index.directory ? t("DEPwD programme pages checked (UTC) · ","DEPwD योजना पेज जाँचे गए (UTC) · ") + index.directory.date + t(". Confirm eligibility and deadlines at source.", "। पात्रता और तारीख मूल स्रोत पर देखें।")
        : t("Programme refresh unavailable. Showing a bundled reference list. Dates may be old.", "नई सूची उपलब्ध नहीं। सहेजी गई संदर्भ सूची की तारीखें पुरानी हो सकती हैं।")}
    </p>
    <details className="sourceIndex">
      <summary>
        {index.loading
          ? t("Checking sources…", "स्रोत देख रहे हैं…")
          : index.dates.length
            ? t("Daily index", "दैनिक सूची") +
              " · " +
              index.imported.length +
              t(" jobs", " नौकरियाँ") +
              " · " +
              (index.directory?.items.length ?? 0) +
              t(" programmes", " योजनाएँ") + " · " + index.inclusive.length + t(" dated inclusive notices", " दिनांकित समावेशी सूचनाएँ")
            : t("Daily index unavailable", "दैनिक सूची उपलब्ध नहीं है")}
      </summary>
      <p>
        {t(
          "Last successful imports (UTC). Check each original notice before applying. General jobs may have no disability reservation.",
          "अंतिम सफल अपडेट (UTC)। आवेदन से पहले मूल सूचना देखें। सामान्य नौकरियों में आरक्षण ज़रूरी नहीं है।",
        )}
      </p>
      <ul>
        {index.dates.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <a href="https://depwd.gov.in/en/schemes-and-services/">
        {t("Open government directory", "सरकारी सूची देखें")} ↗
      </a>
    </details>
    </>
  );
}

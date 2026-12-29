import { inclusiveDirectory, inclusiveKinds, availableReviewed } from "./inclusive";
import fallback from "./programmes.json";
import { channels as original, inFeed } from "../opportunities/data";
import { paths } from "../learning/catalog";
import { events } from "../discovery/catalog";
import { resources } from "../resources/catalog";

export const kinds = [
  "Scholarships",
  "Schemes",
  "Free learning",
  "Equipment camps",
  "Hackathons",
  "Job fairs",
  "Campaigns",
  "Jobs",
];
export const browseKinds = [...kinds, ...inclusiveKinds];
export type Card = {
  title: string;
  category: string;
  provider: string;
  details: string;
  url: string;
  source: string;
  endsOn?: string;
  area?: string;
  fee?: "free" | "free learning";
};
export type Submission = Card & {
  id: string;
  until: string;
  status: "Pending" | "Approved" | "Rejected";
  owner: string;
};
export const today = (now: number) =>
  new Date(now + 19800000).toISOString().slice(0, 10);
export const key = "abiliti360.hub.v1";
export function safe(url: string) {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      u.hostname.includes(".") &&
      !u.port &&
      !/[\s\\]/.test(url)
    );
  } catch {
    return false;
  }
}
export function load(): { rows: Submission[]; failed: boolean } {
  try {
    const rows = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (
      Array.isArray(rows) &&
      rows.every(
        (x) =>
          x &&
          [x.id, x.title, x.provider, x.details, x.url, x.until, x.owner].every(
            (v) => typeof v === "string" && v.length > 0 && v.length <= 500,
          ) &&
          safe(x.url) &&
          x.source === "Local demo" &&
          kinds.includes(x.category) &&
          ["Pending", "Approved", "Rejected"].includes(x.status) &&
          /^\d{4}-\d\d-\d\d$/.test(x.until),
      )
    )
      return { rows, failed: false };
  } catch {}
  return { rows: [], failed: true };
}
export function duplicate(a: Card, b: Card) {
  const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const canonical = (s: string) => {
    const u = new URL(s);
    u.hash = "";
    for (const k of [...u.searchParams.keys()])
      if (/^utm_/i.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    return u.href.replace(/\/$/, "");
  };
  return (
    canonical(a.url) === canonical(b.url) ||
    (clean(a.title) === clean(b.title) &&
      clean(a.provider) === clean(b.provider))
  );
}
export function directory(
  now: number,
  channels = original,
  programmes = fallback,
  inclusive: Card[] = [],
  checkedInclusive: string[] = [],
) {
  const cards: Card[] = [];
  function add(
    category: string,
    title: string,
    provider: string,
    url: string,
    details: string,
    source = "Directory",
  ) {
    if (!cards.some((c) => c.url === url))
      cards.push({ title, provider, category, url, details, source });
  }
  for (const r of [...inclusive, ...availableReviewed(now, checkedInclusive)].filter((x) => x.endsOn && x.endsOn >= today(now))) {
    if (!cards.some((c) => c.url === r.url)) cards.push(r);
  }
  for (const r of inclusiveDirectory)
    add(r.category, r.title, r.provider, r.url, r.details, r.source);
  for (const p of programmes.items) {
    const type = p.url.includes("scholarship")
      ? "Scholarships"
      : p.url.includes("awareness")
        ? "Campaigns"
        : "Schemes";
    add(
      type,
      p.title.replace("Disabities", "Disabilities"),
      "DEPwD",
      p.url,
      "Programme page · Fetched " +
        programmes.date +
        ". Check current intake and eligibility.",
      "Government index",
    );
  }
  for (const r of resources.filter((r) => r.category === "Scholarships"))
    add(
      "Scholarships",
      r.title,
      "Abiliti360 guide",
      "/scholarships?guide=" + r.id,
      r.benefit,
    );
  add(
    "Hackathons",
    "Hack for Inclusion 2026",
    "Vision-Aid India",
    "https://visionaidindia.org/hack-for-inclusion-2026/",
    "Past edition for reference. Check the organiser for new calls.",
  );
  add(
    "Equipment camps",
    "Equipment distribution and assessment",
    "ALIMCO",
    "https://alimco.in/WriteReadData/CMS/Awareness.pdf",
    "Information guide (PDF). Confirm dates and availability directly before travelling.",
  );
  add(
    "Campaigns",
    "Disability rights advocacy",
    "NCPEDP",
    "https://ncpedp.org/",
    "NGO directory link. Check the organisation for participation opportunities.",
  );
  for (const c of channels.filter((c) => c.kind === "Rozgar Mela"))
    add("Job fairs", c.title, c.area, c.sources[0][1], c.description);
  for (const c of paths.flatMap((p) => p.courses))
    add("Free learning", c.title, c.format, c.url, c.cost);
  for (const c of channels.filter(
    (c) =>
      c.kind !== "Rozgar Mela" &&
      inFeed(c, now) &&
      (!c.deadline || Date.parse(c.deadline) > now),
  ))
    add(
      "Jobs",
      c.title,
      c.area,
      c.sources[0][1],
      c.description +
        (c.imported
          ? " Fetched " + c.imported + "."
          : c.deadline
            ? " Deadline " + c.deadline.slice(0, 10) + " · Check exact time."
            : ""),
      c.imported ? "Jobs index" : "Directory",
    );
  for (const e of events.filter((e) => e.start > now)) {
    const category = (
      {
        "Equipment camp": "Equipment camps",
        "Employment fair": "Job fairs",
        Hackathon: "Hackathons",
        Awareness: "Campaigns",
        Workshop: "Free learning",
        Scholarships: "Scholarships",
      } as Record<string, string>
    )[e.type];
    if (category)
      add(
        category,
        e.name,
        e.place.city,
        "/events?event=" + e.id,
        e.date + " · " + e.support,
        "Fictional event",
      );
  }
  // Show one source per topic before the longer lists of jobs and schemes.
  const first = browseKinds
    .map((k) => cards.find((c) => c.category === k))
    .filter((c): c is Card => !!c);
  return [...first, ...cards.filter((c) => !first.includes(c))];
}

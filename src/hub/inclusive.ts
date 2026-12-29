import type { Card } from "./index";

// Reviewed provider entry points, not a claim that registration is open.
export const inclusiveKinds = [
  "Events", "Workshops", "Bootcamps", "Education", "Book & education fairs",
  "Startup & entrepreneurship", "Placement drives", "Certification",
];
export const inclusiveSources = {
  "APD events": "yestoaccess.in",
  "Vision-Aid events": "visionaidindia.org",
  "EnAble India vacancies": "www.enableindia.org",
  "DEPwD notices": "depwd.gov.in",
  "ATF opportunities": "atflabs.org",
} as const;
const datedCategories = new Set([
  ...inclusiveKinds, "Hackathons", "Equipment camps", "Job fairs", "Free learning", "Jobs",
]);

export function readInclusive(name: keyof typeof inclusiveSources, raw: unknown, date: string, now: number): Card[] {
  if (!Array.isArray(raw)) return [];
  const day = new Date(now + 19800000).toISOString().slice(0, 10);
  const seen = new Set<string>();
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const validDay = (v: unknown): v is string =>
    typeof v === "string" && datePattern.test(v) &&
    Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
  return raw.slice(0, 300).flatMap((r): Card[] => {
    if (!r || typeof r.title !== "string" || !r.title.trim() || r.title.length > 180 ||
        /[<>\x00-\x1f\u202a-\u202e]/.test(r.title) ||
        !datedCategories.has(r.category) ||
        !validDay(r.end) || r.end < day ||
        (r.category !== "Jobs" && (!validDay(r.start) || r.start > r.end)) ||
        typeof r.url !== "string" || r.url.length > 300 || /[\s\\]/.test(r.url)) return [];
    try {
      const u = new URL(r.url);
      if (u.protocol !== "https:" || u.host !== inclusiveSources[name] ||
          u.username || u.password || u.hash || seen.has(u.href)) return [];
      seen.add(u.href);
      return [{
        title: r.title, provider: name, category: r.category,
        source: "Inclusive index", url: u.href, endsOn: r.end,
        details: (r.category === "Jobs" ? "Reported closing day: " : "Reported event date: " + r.start + " through ") +
          r.end + " IST · Source checked " + date +
          ". Confirm registration, exact times, fees, eligibility and accommodations with the organiser.",
      }];
    } catch { return []; }
  });
}

type Entry = [category: string, title: string, provider: string, url: string, details: string];
const entries: Entry[] = [
  ["Events", "Yes to Access events & campaigns", "Association of People with Disability",
    "https://yestoaccess.in/events/", "Accessibility workshops and community exhibitions. The calendar includes past events; check new dates."],
  ["Workshops", "Indian Sign Language training", "ISLRTC · Government of India",
    "https://islrtc.nic.in/training-programmes/", "Training programme notices and past workshops. Confirm audience, modality and registration."],
  ["Bootcamps", "Vision-Aid technical learning", "Vision-Aid India",
    "https://visionaidindia.org/educate/", "Technology courses for learners with vision impairment; many are free. Verify current batches and cost."],
  ["Free learning", "Free Hadley learning resources", "Vision-Aid Academy",
    "https://training.visionaid.org/", "Find the Hadley learning resources for vision loss, screen readers and Braille. Partner courses have separate admission conditions."],
  ["Education", "Accessible digital literacy", "Vision-Aid India",
    "https://visionaidindia.org/beginning-digital-literacy-for-the-visually-impaired/", "Virtual course for learners with vision impairment. Check registration and language requirements."],
  ["Book & education fairs", "Accessible books and reading", "DEPwD · Sugamya Pustakalaya",
    "https://depwd.gov.in/en/sugamya-pustakalaya/", "Accessible digital library, not an upcoming book fair. Check library membership and formats."],
  ["Startup & entrepreneurship", "Assistive technology accelerator", "AssisTech Foundation",
    "https://atflabs.org/acceleration-program/", "Mentorship and acceleration information for assistive-technology founders; confirm next cohort."],
  ["Hackathons", "Hackcessible India competition", "University of Sheffield · AssisTech Foundation",
    "https://sites.google.com/sheffield.ac.uk/hackcessible-india/", "Assistive technology challenge for Indian secondary-school teams. Reference edition; check future registration."],
  ["Placement drives", "Disability employment services", "EnAble India",
    "https://www.enableindia.org/livelihood/wage-employment/", "Employment and training support; confirm placement drive dates with the provider."],
  ["Certification", "Digital accessibility testing training", "Vision-Aid India",
    "https://visionaidindia.org/digital-accessibility-testing/", "Accessibility testing training pathway. Verify the next cohort and certificate requirements."],
  ["Jobs", "NGO recruitment and vacancies", "EnAble India",
    "https://www.enableindia.org/get-involved/", "Organisation recruitment page; the roles may have different suitability requirements. Confirm current deadlines."],
  ["Jobs", "Public disability-sector notices", "DEPwD",
    "https://depwd.gov.in/en/whats-new-2/", "Government notices and announcements; some are historical or administrative. Check the individual recruitment advertisement."],
  ["Events", "Vision-Aid event calendar", "Vision-Aid India",
    "https://visionaidindia.org/events/", "Organisation event archive and updates. Confirm whether any future event is announced."],
];
export const inclusiveDirectory: Card[] = entries.map(([category,title,provider,url,details]) => ({
  category,title,provider,url,details,source:"Inclusive directory",
}));

/** Editorial notices checked against original published pages on 29 December 2026. */
export const reviewedNotices: Card[] = [
  {
    title: "Digital Accessibility · January 2027", category: "Certification",
    provider: "NPTEL · IIIT Delhi", source: "Reviewed notices",
    url: "https://nptel.ac.in/courses/107106858?semester=jan2027",
    endsOn: "2027-01-25",
    details: "Online · Enrol by 25 Jan 2027; course starts 18 Jan. Free learning; optional certificate exam has separate terms. Source reviewed 29 Dec 2026. Confirm enrolment and accessibility.",
  },
  {
    title: "Digital Inclusive Tech India Conference 2027", category: "Events",
    provider: "Srujan Inclusive Tech · IAAP India", source: "Reviewed notices",
    url: "https://iaapchapters.org/india/events/digital-inclusive-tech-india-conference-2027/",
    endsOn: "2027-01-23",
    details: "Pune · 23 Jan 2027, 8:30 AM–5:30 PM IST. Accessibility and inclusive technology conference. The organiser plans captions, ISL interpretation and step-free access; confirm arrangements, ticket cost and availability. Source reviewed 29 Dec 2026.",
  },
];

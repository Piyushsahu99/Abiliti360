import { Save, guideUrl } from "../account/store";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Accessibility,
  BookOpen,
  ChevronDown,
  IdCard,
  Landmark,
  Route,
  Scale,
  TrainFront,
  Search,
} from "lucide-react";
import { resources, reviewed, stages, type Resource } from "./catalog";
import "./directory.css";
const icons = {
  Identity: IdCard,
  Pension: Landmark,
  Equipment: Accessibility,
  Scholarships: BookOpen,
  Training: Route,
  Travel: TrainFront,
  Rights: Scale,
};
const sections = {
  schemes: "All topics",
  scholarships: "Scholarships",
  rights: "Rights",
  travel: "Travel",
};
const incomes = [
  "Any income",
  "Up to ₹2.5 lakh",
  "Above ₹2.5 to ₹8 lakh",
  "Above ₹8 lakh",
];
const aliases: Record<string, string> = {
  Identity: "दिव्यांग प्रमाण पत्र यूडीआईडी",
  Pension: "दिव्यांग पेंशन divyangjan pension",
  Equipment: "सहायक उपकरण wheelchair",
  Scholarships: "छात्रवृत्ति फीस scholarship",
  Training: "कौशल प्रशिक्षण",
  Travel: "रेल यात्रा ट्रेन railway",
  Rights: "अधिकार शिकायत grievance",
};
const normalized = (s: string) => s.toLowerCase().replace(/[\s–-]/g, "");
function Guide({ entry: r }: { entry: Resource }) {
  const Icon = icons[r.category];
  return (
    <article className="guide">
      <div className="guideTop">
        <span className="tile">
          <Icon aria-hidden="true" />
        </span>
        <strong>{r.category}</strong>
        <span>{r.region || "India"}</span>
      </div>
      <h2>{r.title}</h2>
      <Save url={guideUrl(r)} title={r.title} />
      <p>{r.benefit}</p>
      {r.warning && <p className="caution">{r.warning}</p>}
      <details>
        <summary>
          Eligibility and steps<span className="sr-only"> for {r.title}</span>
          <ChevronDown size={18} />
        </summary>
        <h3>Who can use it</h3>
        <p>{r.eligibility}</p>
        <h3>What to prepare</h3>
        <ul>
          {r.documents.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <h3>How to proceed</h3>
        <ol>
          {r.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <h3>Official sources</h3>
        {r.sources.map(([label, url]) => (
          <a key={url} href={url}>
            {label}
            <ArrowUpRight size={16} />
          </a>
        ))}
        <a className="primary" href={r.action[1]}>
          {r.action[0]}
          <ArrowUpRight size={17} />
        </a>
      </details>
      <small>
        Sources reviewed <time dateTime={reviewed}>13 Dec 2026</time>
      </small>
    </article>
  );
}
function Menu({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: string;
  change: (next: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
export function Directory({ page, title }: { page: string; title: string }) {
  const all = page === "schemes";
  const initial = sections[page as keyof typeof sections];
  const [topic, topicSet] = useState<string>(initial),
    [query, search] = useState(
      new URLSearchParams(location.search).has("adip")
        ? "ADIP"
        : (new URLSearchParams(location.search).get("guide") ?? ""),
    ),
    [stage, level] = useState("All levels"),
    [income, budget] = useState(incomes[0]),
    [scope, region] = useState("All locations");
  const study = topic === "Scholarships";
  function reset() {
    search("");
    topicSet(initial);
    level("All levels");
    budget(incomes[0]);
    region("All locations");
  }
  const matches = resources.filter((r) => {
    if (topic !== "All topics" && r.category !== topic) return false;
    if (
      (scope === "Uttar Pradesh only" && !r.region) ||
      (scope === "National only" && r.region)
    )
      return false;
    if (study && stage !== "All levels" && !r.levels?.includes(stage))
      return false;
    if (
      study &&
      r.income &&
      r.income < [0, 1, 250001, 800001][incomes.indexOf(income)]
    )
      return false;
    return normalized(
      [
        r.title,
        r.category,
        r.region,
        r.benefit,
        r.eligibility,
        r.id,
        aliases[r.category],
        ...r.documents,
      ].join(" "),
    ).includes(normalized(query));
  });
  return (
    <div className="directory">
      <div className="guideTop">
        <span className="badge">India · Resource guide</span>
        {!all && <Link to="/schemes">All resources →</Link>}
      </div>
      <h1>{title}</h1>
      <p>
        {page === "rights"
          ? "Section 3 of the Rights of Persons with Disabilities Act, 2016 addresses equality and non-discrimination. Choose a channel based on the organisation involved."
          : page === "travel"
            ? "Check railway concessions and find the official channel for a train journey issue."
            : "Compare benefits, documents and application steps. Use the official portal to check dates and final eligibility."}
      </p>
      {page === "rights" && (
        <a href="https://megsocialwelfare.gov.in/acts/rpd_act_2016.pdf">
          Read the RPwD Act (PDF) ↗
        </a>
      )}
      <section className="finder" aria-label="Filter resources">
        <div className="choices">
          <label>
            <span className="flex items-center gap-2">
              <Search size={17} />
              Search resources
            </span>
            <input
              type="search"
              placeholder={study ? "Try tuition or degree" : "Try UDID or पेंशन"}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {all && (
            <Menu
              label="Topic"
              options={["All topics", ...Object.keys(icons)]}
              value={topic}
              change={(next) => {
                topicSet(next);
                level("All levels");
                budget(incomes[0]);
              }}
            />
          )}
          {(all || study) && (
            <Menu
              label="Coverage"
              options={["All locations", "National only", "Uttar Pradesh only"]}
              value={scope}
              change={region}
            />
          )}
          {study && (
            <>
              <Menu
                label="Study level"
                options={["All levels", ...stages]}
                value={stage}
                change={level}
              />
              <Menu
                label="Annual family income"
                options={incomes}
                value={income}
                change={budget}
              />
            </>
          )}
        </div>
        {study && (
          <p>
            Income filters apply to listed scholarship ceilings. Institute
            waivers without an income test stay visible. No income details are
            saved.
          </p>
        )}
        <div className="guideTop">
          <strong role="status">
            {matches.length} {matches.length === 1 ? "resource" : "resources"}
          </strong>
          <button onClick={reset}>Clear filters</button>
        </div>
      </section>
      <p className="disclaimer">
        Selected guidance only. Application windows are unconfirmed. Never
        upload documents to Abiliti360.
      </p>
      {!matches.length ? (
        <section className="guide">
          <h2>No matching resources</h2>
          <p>
            Try a broader search or clear the filters. This result does not
            determine eligibility.
          </p>
        </section>
      ) : (
        <section className="guideGrid" aria-label="Results">
          {matches.map((r) => (
            <Guide key={r.id} entry={r} />
          ))}
        </section>
      )}
    </div>
  );
}

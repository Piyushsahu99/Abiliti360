import { useCopy } from "../copy";
import TravelPlanner from "../discovery/TravelPlanner";
import { useLang, hindiFilter, names } from "../language";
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
  const copy = useCopy();

  const { t } = useLang();
  const Icon = icons[r.category];
  return (
    <article className="guide">
      <div className="guideTop">
        <span className="tile">
          <Icon aria-hidden="true" />
        </span>
        <strong>{t(r.category, hindiFilter(r.category))}</strong>
        <span>{r.region || copy("India")}</span>
      </div>
      <h2>{r.title}</h2>
      <Save url={guideUrl(r)} title={r.title} />
      <p>{r.benefit}</p>
      {r.warning && <p className="caution">{r.warning}</p>}
      <details>
        <summary>
          {t("Eligibility and steps", "पात्रता और प्रक्रिया")}
          <span className="sr-only">
            {" "}
            {copy("for")} {r.title}
          </span>
          <ChevronDown size={18} />
        </summary>
        <h3>{t("Who can use it", "कौन लाभ ले सकता है")}</h3>
        <p>{r.eligibility}</p>
        <h3>{t("What to prepare", "ज़रूरी दस्तावेज़")}</h3>
        <ul>
          {r.documents.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <h3>{t("How to proceed", "आवेदन कैसे करें")}</h3>
        <ol>
          {r.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <h3>{t("Official sources", "आधिकारिक स्रोत")}</h3>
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
        {copy("Sources reviewed")}{" "}
        <time dateTime={reviewed}>{copy("13 Dec 2026")}</time>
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
  const { t } = useLang();
  return (
    <label>
      {t(label, hindiFilter(label))}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((v) => (
          <option key={v} value={v}>
            {t(v, hindiFilter(v))}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Directory({ page, title }: { page: string; title: string }) {
  const copy = useCopy();

  const { t } = useLang();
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
      <div className="directoryIntro">
      <div className="guideTop">
        <span className="badge">{copy("India · Resource guide")}</span>
        {!all && <Link to="/schemes">{copy("All resources →")}</Link>}
      </div>
      <h1>{t(title, names[page])}</h1>
      {all || page === "scholarships" ? (
        <Link className="secondary" to="/match">
          {t("Check scheme eligibility", "योजना की पात्रता जाँचें")} →
        </Link>
      ) : null}
      <p>
        {page === "rights"
          ? copy(
              "Section 3 of the Rights of Persons with Disabilities Act, 2016 addresses equality and non-discrimination. Choose a channel based on the organisation involved.",
            )
          : page === "travel"
            ? copy(
                "Check railway concessions and find the official channel for a train journey issue.",
              )
            : t(
                "Compare benefits, documents and application steps. Use the official portal to check dates and final eligibility.",
                "लाभ, दस्तावेज़ और आवेदन प्रक्रिया देखें। अंतिम पात्रता और तिथि आधिकारिक पोर्टल पर जाँचें।",
              )}
      </p>
      {page === "travel" && <TravelPlanner />}
      {page === "travel" && (
        <section className="guide" aria-label={t("Travel assistance", "यात्रा सहायता")}>
          <h2>{t("Need someone to travel with you?", "यात्रा में किसी साथी की जरूरत है?")}</h2>
          <p>{t("Request a volunteer companion for a planned journey, or open a city or train discussion group. Confirm accessibility with the transport operator before departure. This is not a paid or emergency transport service.", "यात्रा के लिए स्वयंसेवक साथी का अनुरोध करें, या शहर और ट्रेन के सहायता समूह खोलें। यात्रा से पहले परिवहन सेवा से सुलभता की पुष्टि करें। यह भुगतान वाली या आपातकालीन सेवा नहीं है।")}</p>
          <div className="choices">
            <Link className="primary" to="/assistance?topic=Travel%20companion">{t("Request a travel companion", "यात्रा साथी का अनुरोध करें")}</Link>
            <Link className="secondary" to="/community">{t("Find a travel support group", "यात्रा सहायता समूह खोजें")}</Link>
          </div>
        </section>
      )}
      {page === "rights" && (
        <a href="https://megsocialwelfare.gov.in/acts/rpd_act_2016.pdf">
          {copy("Read the RPwD Act (PDF) ↗")}
        </a>
      )}
      </div>
      <section className="finder" aria-label="Filter resources">
        <div className="choices">
          <label>
            <span className="flex items-center gap-2">
              <Search size={17} />
              {t("Search resources", "संसाधन खोजें")}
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
            {copy(
              "Income filters apply to listed scholarship ceilings. Institute waivers without an income test stay visible. No income details are saved.",
            )}
          </p>
        )}
        <div className="guideTop">
          <strong role="status">
            {matches.length}{" "}
            {matches.length === 1 ? copy("resource") : copy("resources")}
          </strong>
          <button onClick={reset}>{t("Clear filters", "फ़िल्टर हटाएँ")}</button>
        </div>
      </section>
      <p className="disclaimer">
        {copy(
          "Selected guidance only. Application windows are unconfirmed. Never upload documents to Abiliti360.",
        )}
      </p>
      {!matches.length ? (
        <section className="guide">
          <h2>{t("No matching resources", "कोई संसाधन नहीं मिला")}</h2>
          <p>
            {copy(
              "Try a broader search or clear the filters. This result does not determine eligibility.",
            )}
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


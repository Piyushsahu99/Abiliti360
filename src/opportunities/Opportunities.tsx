import { useIndex, IndexStatus } from "../opportunities/live";
import { useCopy } from "../copy";
import { useLang, hindiFilter, names } from "../language";
import { Save } from "../account/store";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  BriefcaseBusiness,
  ChevronDown,
  GraduationCap,
  ClipboardList,
  MapPin,
  ArrowUpRight,
  FileText,
} from "lucide-react";
import {
  campuses,
  inFeed,
  deadlineLabel,
  reviewDate,
  type Source,
  type Campus,
  type Channel,
} from "./data";
import { AddApplication, Tracker, useTracker } from "./Tracker";
import "../resources/directory.css";
import "./opportunities.css";
function Sources({ links, date }: { links: Source[]; date?: string }) {
  return (
    <>
      <div className="opSources">
        {links.map(([label, href]) => (
          <a href={href} key={href}>
            {label}
            <ArrowUpRight size={15} />
          </a>
        ))}
      </div>
      <small>
        {date
          ? "Fetched " + date + " · Verify before applying"
          : "Sources reviewed " + reviewDate}
      </small>
    </>
  );
}
function College({ c }: { c: Campus }) {
  const copy = useCopy();

  return (
    <article className="guide school">
      <div className="opLine">
        <span className="tile">
          <GraduationCap />
        </span>
        <span className="opLine">
          <MapPin size={16} />
          {c.city}
        </span>
      </div>
      <h2>{c.title}</h2>
      <p>{c.name}</p>
      <h3>{copy("Courses")}</h3>
      <p>{c.courses}</p>
      <details>
        <summary>
          {copy("Admission, fees and access")}{" "}
          <span className="sr-only">
            {copy("for")} {c.title}
          </span>
          <ChevronDown size={18} />
        </summary>
        <h3>{copy("How to apply")}</h3>
        <p>{c.admission}</p>
        <h3>{copy("Fees and exemptions")}</h3>
        <p>{c.fees}</p>
        <h3>{copy("Campus and hostel access")}</h3>
        <p>{c.access}</p>
        <h3>{copy("Official sources")}</h3>
        <Sources links={c.sources} />
      </details>
    </article>
  );
}
function Job({
  c,
  now,
  track,
}: {
  c: Channel;
  now: number;
  track: () => void;
}) {
  const copy = useCopy();

  const expired = c.deadline && now >= Date.parse(c.deadline);
  return (
    <article className="guide job">
      <div className="opLine">
        <strong>{c.kind}</strong>
        <span>
          {c.imported
            ? now - Date.parse(c.imported) > 7 * 86400000
              ? copy("Older snapshot")
              : c.provider === "Eyeway"
                ? copy("Check notice")
                : copy("Deadline unverified")
            : c.deadline
              ? copy("Dated notice")
              : copy("Career portal")}
        </span>
      </div>
      <h2>{c.title}</h2>
      <p>{c.area}</p>
      {c.deadline && (
        <p className="due">
          <time dateTime={c.deadline}>{deadlineLabel(c.deadline, now)}</time>
        </p>
      )}
      <p>{c.description}</p>
      <Sources links={c.sources} date={c.imported} />
      {!expired && <Save url={c.sources[0][1]} title={c.title} />}
      {!expired && (
        <button
          className="secondary"
          aria-label={"Track application · " + c.title}
          onClick={track}
        >
          <ClipboardList size={18} />
          {copy("Track application")}
        </button>
      )}
    </article>
  );
}
const prompts = [
  [
    "Resume checklist",
    "Use clear headings, selectable text and a single reading order. Add a project bullet with the problem, your contribution and a measurable result. Check that the PDF reads in the right order and links work.",
  ],
  [
    "Practise an interview",
    "Pick a project and answer “What went wrong, what did you do and what changed?” Try a 60-second answer. Describe your own contribution and one lesson.",
  ],
  [
    "Ask for an accommodation",
    "Sample message — “I’m interviewing for [role] on [date]. Could you arrange [captions, step-free access or an accessible test format]? Please confirm the arrangement and a contact for the day.” Send through the employer’s official channel.",
  ],
];
export function Opportunities({
  title,
  education,
}: {
  title: string;
  education: boolean;
}) {
  const copy = useCopy();

  const { t } = useLang();
  const params = new URLSearchParams(location.search);
  const [q, search] = useState(education ? "" : (params.get("role") ?? "")),
    [filter, choose] = useState("All"),
    [view, setView] = useState("Browse"),
    [mode, kind] = useState(
      params.has("focus")
        ? "Disability employment"
        : params.has("feed")
          ? "Imported listings"
          : "All sources",
    );
  const store = useTracker();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const match = (...v: string[]) =>
    v.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const schools = campuses.filter(
    (c) =>
      (filter === "All" || filter === c.city) &&
      match(c.title, c.name, c.city, c.courses, c.access, c.admission, c.fees),
  );
  const index = useIndex(!education);
  const { channels } = index;
  const jobs = channels.filter(
    (c) =>
      inFeed(c, now) &&
      (filter === "All" || filter === c.kind) &&
      match(c.title, c.area, c.description, c.kind) &&
      (mode === "All sources" ||
        (mode === "Disability employment" &&
          (c.kind === mode ||
            (c.reserved && c.deadline && Date.parse(c.deadline) > now))) ||
        (mode === "Imported listings" && c.imported) ||
        (mode === "PwBD reservation" &&
          c.reserved &&
          c.deadline &&
          Date.parse(c.deadline) > now) ||
        (mode === "Career portals"
          ? !c.deadline && !c.imported
          : c.deadline &&
            (mode === "Upcoming deadlines"
              ? Date.parse(c.deadline) > now
              : mode === "Past deadlines" && Date.parse(c.deadline) <= now))),
  );
  // Show imminent deadlines before undated resources and older notices.
  function order(item: Channel) {
    if (!item.deadline)
      return item.kind === "Disability employment"
        ? Number.MAX_SAFE_INTEGER - 2
        : item.imported
          ? Number.MAX_SAFE_INTEGER
          : Number.MAX_SAFE_INTEGER - 1;
    const end = Date.parse(item.deadline);
    return end > now ? end : Infinity;
  }
  jobs.sort((a, b) => order(a) - order(b));
  const count = education ? schools.length : jobs.length;
  const change = (v: string) => {
    setView(v);
    window.scrollTo(0, 0);
  };
  return (
    <div className="directory opportunities">
      <div className="directoryIntro">
      <div className="opLine">
        <span className="badge">
          {education ? copy("Campus guide") : copy("Career guide")}
        </span>
        <Link to={education ? "/scholarships" : "/education"}>
          {education ? copy("Compare scholarships") : copy("Explore colleges")}{" "}
          →
        </Link>
      </div>
      <h1>{t(title, names[education ? "education" : "jobs"])}</h1>
      {!education && <IndexStatus index={index} />}
      {!education ? (
        <Link className="secondary" to="/match?jobs">
          {t("Match jobs to my skills", "कौशल के अनुसार नौकरी खोजें")} →
        </Link>
      ) : null}
      <p>
        {education
          ? copy(
              "Check admission routes, fees and hostel access. Confirm room availability and current charges before travelling.",
            )
          : copy(
              "Dated notices have published deadlines. Career portals are places to search, not confirmed vacancies. Imported listings are snapshots. Search by provider, city or role. Only the PwBD reservation filter requires an explicit reservation.",
            )}
      </p>
      </div>
      {!education && (
        <>
          <div className="opLine switcher">
            {["Browse", "My applications", "Preparation"].map((s, i) => {
              const Icon = [BriefcaseBusiness, ClipboardList, BookOpen][i];
              return (
                <button
                  key={s}
                  aria-pressed={view === s}
                  className={view === s ? "primary" : "secondary"}
                  onClick={() => change(s)}
                >
                  <Icon size={18} />
                  {t(s, ["खोजें", "मेरे आवेदन", "तैयारी"][i])}
                  {i === 1 ? " (" + store.list.length + ")" : ""}
                </button>
              );
            })}
          </div>
          {store.error && (
            <p role="alert">
              {copy(
                "Browser storage unavailable or unreadable. Tracker changes last only on this page.",
              )}
            </p>
          )}
          <p role="status">{store.message}</p>
        </>
      )}
      {view === "My applications" ? (
        <Tracker store={store} />
      ) : view === "Preparation" ? (
        <section className="prep">
          <h2>{copy("Prepare for a role")}</h2>
          {prompts.map(([name, body]) => (
            <article className="guide" key={name}>
              <FileText />
              <h3>{name}</h3>
              <p>{body}</p>
            </article>
          ))}
        </section>
      ) : (
        <>
          <section className="finder" aria-label="Search and filters">
            <div className="choices">
              <label>
                {education
                  ? t("Search colleges", "कॉलेज खोजें")
                  : t("Search opportunities", "अवसर खोजें")}
                <input
                  type="search"
                  value={q}
                  placeholder={
                    education ? "Try Kanpur or diploma" : "Try PwBD or remote"
                  }
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <label>
                {education ? t("City", "शहर") : t("Category", "श्रेणी")}
                <select value={filter} onChange={(e) => choose(e.target.value)}>
                  {[
                    "All",
                    ...new Set(
                      education
                        ? campuses.map((c) => c.city)
                        : channels.map((c) => c.kind),
                    ),
                  ].map((s) => (
                    <option key={s} value={s}>
                      {t(s, hindiFilter(s))}
                    </option>
                  ))}
                </select>
              </label>
              {!education && (
                <label>
                  {t("Source type", "स्रोत का प्रकार")}
                  <select value={mode} onChange={(e) => kind(e.target.value)}>
                    {[
                      "All sources",
                      "Disability employment",
                      "Imported listings",
                      "Upcoming deadlines",
                      "PwBD reservation",
                      "Career portals",
                      "Past deadlines",
                    ].map((m) => (
                      <option key={m} value={m}>
                        {t(m, hindiFilter(m))}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <div className="guideTop">
              <strong role="status">
                {count} {count === 1 ? copy("result") : copy("results")}
              </strong>
              <button
                onClick={() => {
                  search("");
                  choose("All");
                  kind("All sources");
                }}
              >
                {t("Clear filters", "फ़िल्टर हटाएँ")}
              </button>
            </div>
          </section>
          {count === 0 ? (
            <p className="guide">
              {copy(
                "No matches. Try a different keyword or clear the filters.",
              )}
            </p>
          ) : (
            <div className="guideGrid">
              {education
                ? schools.map((c) => <College c={c} key={c.id} />)
                : jobs.map((c) => (
                    <Job
                      key={c.id}
                      c={c}
                      now={now}
                      track={() => store.select(c)}
                    />
                  ))}
            </div>
          )}
          {education && (
            <div className="guide visit">
              <h2>{copy("Before a campus visit")}</h2>
              <p>
                {copy(
                  "Ask about the route from the gate to your department, accessible toilets, lifts, lab benches and evacuation support. Confirm hostel access separately.",
                )}
              </p>
              <Link to="/assistance">
                {copy("Try a demo support request →")}
              </Link>
            </div>
          )}
        </>
      )}
      <AddApplication store={store} done={() => change("My applications")} />
    </div>
  );
}


import { OpportunityNav } from "./OpportunityNav";
import { useIndex, IndexStatus } from "../opportunities/live";
import { useLang } from "../language";
import { useCopy } from "../copy";
import { usePortal, type Org, type Post } from "./portal";
import { Save } from "../account/store";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  directory,
  duplicate,
  key,
  kinds,
  browseKinds,
  load,
  safe,
  today,
  type Card,
  type Submission,
} from "./index";
import "./hub.css";
function Listing({ item }: { item: Card }) {
  const copy = useCopy();

  return (
    <>
      <div className="guideTop">
        <strong>{item.category}</strong>
        <span>{item.source}</span>
      </div>
      <h2>{item.title}</h2>
      <p>{item.provider}</p>
      <p>{item.details}</p>
      {item.url.startsWith("/") ? (
        <Link to={item.url}>
          {copy("Explore")} {item.title} →
        </Link>
      ) : (
        <a href={item.url} rel="noreferrer">
          {copy("Visit")} {new URL(item.url).hostname} ↗
        </a>
      )}
    </>
  );
}
export function Hub({ page, title }: { page: string; title: string }) {
  const copy = useCopy();

  const { t } = useLang();
  const [{ rows, failed }, set] = useState(load);
  const [message, say] = useState("");
  const [now, clock] = useState(Date.now);
  const [category, choose] = useState("All");
  const [source, select] = useState(
    new URLSearchParams(location.search).has("demo")
      ? "Local demo"
      : "All real sources",
  );
  const [term, search] = useState("");
  const [limit, expand] = useState(8);
  const [datedOnly, setDatedOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => clock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const review = page === "admin",
    submit = page === "organizations",
    browse = !review && !submit;
  const active = rows.filter((r) => r.until >= today(now));
  const index = useIndex(browse);
  const base = directory(now, index.channels, index.directory, index.inclusive, index.checkedInclusive);
  const portal = usePortal(browse);
  const cards: (Card & { org?: Org; post?: Post })[] = [
    ...(portal.board?.rows || [])
      .filter((o) => o.status === "Approved")
      .flatMap((org) =>
        org.listings
          .filter((x) => x.status === "Approved" && x.until >= today(now))
          .map((post) => ({
            ...post,
            org,
            post,
            details: post.details + " · Through " + post.until + " IST",
            provider: org.name + " · " + org.city,
            source: "Member organizations",
          })),
      ),
    ...active
      .filter((r) => r.status === "Approved")
      .map((r) => ({
        ...r,
        details: r.details + " · Through " + r.until + " IST",
      })),
    ...base,
  ];
  const matches = cards.filter(
    (x) =>
      (!datedOnly || (x.endsOn && x.endsOn >= today(now))) &&
      (!freeOnly || x.fee === "free" || x.fee === "free learning") &&
      (category === "All" || x.category === category) &&
      (source === "All real sources"
        ? !["Local demo", "Fictional event"].includes(x.source)
        : source === x.source) &&
      [x.provider, x.title, x.details, x.category]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase().trim()),
  ).sort((a, b) => datedOnly || freeOnly
    ? (a.endsOn || "9999").localeCompare(b.endsOn || "9999") : 0);
  function save(next: Submission[], msg: string) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set({ rows: next, failed: false });
      say(msg);
      return true;
    } catch {
      say("Could not save. Check browser storage and try again.");
      return false;
    }
  }
  return (
    <div className="directory hub">
      <div className="directoryIntro">
      <div className="guideTop">
        <span className="badge">
          {browse
            ? copy("India · Source directory")
            : copy("Local demo · No account access")}
        </span>
        {page !== "opportunities" && (
          <Link to="/opportunities">{copy("Opportunity Hub")}</Link>
        )}
        {!submit && (
          <Link to="/organizations">{copy("Submit an opportunity")}</Link>
        )}
        {!review && (!browse || portal.board?.staff) && <Link to="/admin">{copy("Review queue")}</Link>}
      </div>
      <h1>{title}</h1>
      {browse && <OpportunityNav current="all" />}
      {browse && <IndexStatus index={index} />}
      <p>
        {browse
          ? copy(
              "Search jobs, schemes, education and events. Check dates and access with each provider. Directory links do not confirm open registration.",
            )
          : copy(
              "Use fictional submissions only. Anyone using this browser can review them. No identity checks, public posts or external messages.",
            )}
      </p>
      </div>
      {browse && (
        <section className="finder" aria-label={t("Inclusive opportunity shortcuts", "समावेशी अवसर")}>
          <h2>{t("Step into your next opportunity", "अपने अगले अवसर की ओर बढ़ें")}</h2>
          <p>{t("Find disability-focused camps, skills, recruitment and innovation programmes from public organiser pages. You deserve access to opportunities, not just information.", "दिव्यांगजन के लिए शिविर, कौशल, भर्ती और नवाचार कार्यक्रम सीधे आयोजकों के पृष्ठों से खोजें। अवसरों तक पहुँच आपका अधिकार है।")}</p>
          <div className="guideTop">
            <button type="button" onClick={() => { choose("All"); select("Inclusive index"); search(""); setDatedOnly(false); setFreeOnly(false); expand(8); }}>
              {t("Dated organiser notices", "दिनांकित आयोजक सूचनाएँ")}
            </button>
            <button type="button" onClick={() => { choose("All"); select("Reviewed notices"); search(""); setDatedOnly(false); setFreeOnly(false); expand(8); }}>
              {t("Upcoming reviewed notices", "समीक्षित आगामी सूचनाएँ")}
            </button>
            <button type="button" onClick={() => { choose("All"); select("Inclusive directory"); search(""); setDatedOnly(false); setFreeOnly(false); expand(8); }}>
              {t("Browse trusted organisations", "विश्वसनीय संस्थाएँ देखें")}
            </button>
            <Link to="/events">{t("Events & local camps", "स्थानीय कार्यक्रम और शिविर")}</Link>
          </div>
          <small>{t("Provider links are not proof of open registration or confirmed accessibility. No notices found? Check the source calendar.", "स्रोत लिंक खुले पंजीकरण या सुगम्यता की पुष्टि नहीं हैं। सूची खाली हो तो आयोजक का कैलेंडर देखें।")}</small>
        </section>
      )}
      {browse && typeof portal.member === "object" && (
        <div className="guideTop">
          <button
            disabled={portal.busy}
            onClick={() => void portal.act("list")}
          >
            {copy("Refresh member listings")}
          </button>
          <span role="status">
            {portal.busy ? copy("Updating…") : portal.notice}
          </span>
          <span role="alert">{portal.error}</span>
        </div>
      )}
      {failed && (
        <p role="alert">
          {copy(
            "Local records could not be read. Changes disabled to protect existing records.",
          )}
        </p>
      )}
      {submit && (
        <form
          className="finder"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              d = new FormData(form);
            const get = (k: string) => String(d.get(k) ?? "").trim();
            const row: Submission = {
              title: get("title"),
              provider: get("provider"),
              details: get("details"),
              category: get("category"),
              owner: get("owner"),
              until: get("until"),
              url: get("url"),
              id: crypto.randomUUID(),
              status: "Pending",
              source: "Local demo",
            };
            if (!row.title || !row.provider || !row.details)
              return say("Enter a title, organisation and access details.");
            if (!safe(row.url))
              return say("Use a public HTTPS link without login information.");
            if (row.until < today(Date.now()))
              return say("Choose today or a later closing day.");
            if (
              [
                ...active.filter((r) => r.status !== "Rejected"),
                ...base.filter((x) => x.url.startsWith("https://")),
              ].some((x) => duplicate(x, row))
            )
              return say("Duplicate listing. Check the source link and title.");
            if (save([row, ...active], "Saved for local review.")) form.reset();
          }}
        >
          <div className="choices">
            <label>
              {copy("Organisation type")}
              <select name="owner">
                <option>NGO</option>
                <option>Employer</option>
              </select>
            </label>
            <label>
              {copy("Organisation name")}
              <input name="provider" required maxLength={90} />
            </label>
            <label>
              {copy("Opportunity title")}
              <input name="title" required maxLength={130} />
            </label>
            <label>
              {copy("Category")}
              <select name="category">
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              {copy("Source URL")}
              <input
                name="url"
                required
                type="url"
                maxLength={500}
                placeholder="https://example.org/event"
              />
            </label>
            <label>
              {copy("Closing day (IST)")}
              <input
                name="until"
                type="date"
                required
                min={today(now)}
                max="2099-12-31"
              />
            </label>
          </div>
          <label>
            {copy("Location, eligibility and access arrangements")}
            <textarea name="details" required maxLength={350} />
          </label>
          <button className="primary" disabled={failed}>
            {copy("Submit for review")}
          </button>
        </form>
      )}
      <div role="status">{message}</div>
      {browse ? (
        <>
          <section className="finder" aria-label="Opportunity filters">
            <div className="choices">
              <label>
                {copy("Search opportunities")}
                <input
                  type="search"
                  value={term}
                  placeholder="Try training or remote"
                  onChange={(e) => {
                    search(e.target.value);
                    expand(8);
                  }}
                />
              </label>
              <label>
                {copy("Opportunity category")}
                <select
                  value={category}
                  onChange={(e) => {
                    choose(e.target.value);
                    expand(8);
                  }}
                >
                  {["All", ...browseKinds].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                {copy("Listing source")}
                <select
                  value={source}
                  onChange={(e) => {
                    select(e.target.value);
                    expand(8);
                  }}
                >
                  {[
                    "All real sources",
                    ...(portal.board ? ["Member organizations"] : []),
                    "Government index",
                    "Jobs index",
                    "Inclusive index",
                    "Reviewed notices",
                    "Inclusive directory",
                    "Directory",
                    "Local demo",
                    "Fictional event",
                  ].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="choices">
              <label><input type="checkbox" checked={datedOnly} onChange={(e) => { setDatedOnly(e.target.checked); expand(8); }} /> {t("Dated organiser notices only", "केवल दिनांकित आयोजक सूचनाएँ")}</label>
              <label><input type="checkbox" checked={freeOnly} onChange={(e) => { setFreeOnly(e.target.checked); expand(8); }} /> {t("Confirmed free registration or learning", "निःशुल्क पंजीकरण या अध्ययन")}</label>
            </div>
            <small>{t("Free filter excludes uncertain fees; travel and certificate costs may still apply.", "अज्ञात शुल्क वाले अवसर नहीं दिखेंगे; यात्रा और प्रमाणपत्र का शुल्क अलग हो सकता है।")}</small>
            <div className="guideTop">
              <strong role="status">
                {matches.length} {copy("results")}
              </strong>
              <button
                onClick={() => {
                  choose("All");
                  select("All real sources");
                  search("");
                  setDatedOnly(false);
                  setFreeOnly(false);
                  expand(8);
                }}
              >
                {copy("Clear filters")}
              </button>
            </div>
          </section>
          {!matches.length && (
            <p>{copy("No matches. Try another category or source.")}</p>
          )}
          <div className="guideGrid">
            {matches.slice(0, limit).map((item) => (
              <article className="guide" key={item.post?.id || item.url}>
                <Listing item={item} />
                {item.org && !item.org.mine && (
                  <details>
                    <summary>{copy("Report listing")}</summary>
                    <form
                      className="choices"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void portal.act("report", item.org, item.post, {
                          reason: new FormData(e.currentTarget).get("reason"),
                        });
                      }}
                    >
                      <label>
                        {copy("Reason")}
                        <select name="reason">
                          <option>Incorrect details</option>
                          <option>Suspicious link</option>
                          <option>Access issue</option>
                        </select>
                      </label>
                      <button className="primary" disabled={portal.busy}>
                        {copy("Send report")}
                      </button>
                    </form>
                  </details>
                )}
                {item.source !== "Fictional event" &&
                  item.source !== "Local demo" &&
                  !item.org && <Save url={item.url} title={item.title} />}
              </article>
            ))}
          </div>
          {limit < matches.length && (
            <button onClick={() => expand(limit + 8)}>
              {copy("Show more opportunities")}
            </button>
          )}
        </>
      ) : (
        <>
          <h2>
            {review
              ? copy("Review submissions")
              : copy("Your local submissions")}
          </h2>
          {review && (
            <p>
              {copy(
                "Check the source, dates and access details. Approved submissions appear only under Local demo in the hub.",
              )}
            </p>
          )}
          {!active.length && <p>{copy("No current submissions.")}</p>}
          <div className="guideGrid">
            {active.map((item) => (
              <article key={item.id} className="guide">
                <Listing item={item} />
                <p>
                  {item.owner} {copy("· Through")} {item.until} IST ·{" "}
                  <strong>{item.status}</strong>
                </p>
                {review && item.status === "Pending" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save(
                        active.map((r) =>
                          r.id === item.id ? { ...r, status: "Approved" } : r,
                        ),
                        "Approved for the local demo.",
                      );
                    }}
                  >
                    <label>
                      <input type="checkbox" required />{" "}
                      {copy("I checked the source, dates and access details")}
                    </label>
                    <button className="primary">
                      {copy("Approve locally")}
                    </button>
                  </form>
                )}
                {review && item.status !== "Rejected" && (
                  <button
                    onClick={() =>
                      save(
                        active.map((r) =>
                          r.id === item.id ? { ...r, status: "Rejected" } : r,
                        ),
                        "Removed from local publication.",
                      )
                    }
                  >
                    {item.status === "Pending"
                      ? copy("Reject")
                      : copy("Unpublish")}
                  </button>
                )}
                {submit && (
                  <button
                    onClick={() =>
                      save(
                        active.filter((r) => r.id !== item.id),
                        "Submission removed.",
                      )
                    }
                  >
                    {copy("Remove submission")}
                  </button>
                )}
              </article>
            ))}
          </div>
          {review && (
            <Link to="/opportunities?demo">
              {copy("View approved demo listings →")}
            </Link>
          )}
          {rows.length > active.length && (
            <button onClick={() => save(active, "Expired records deleted.")}>
              {copy("Delete expired records (")}
              {rows.length - active.length})
            </button>
          )}
        </>
      )}
    </div>
  );
}


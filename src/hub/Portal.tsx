import { useCopy } from "../copy";
import { useLang } from "../language";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ShieldCheck, ArrowUpRight } from "lucide-react";
import { kinds, today } from "./index";
import { usePortal, type Org, type Post } from "./portal";
import "../discovery/local.css";
import "../discovery/discovery.css";
import "./portal.css";
export default function Portal({ admin }: { admin: boolean }) {
  const copy = useCopy();
  const { t } = useLang();
  const { board, busy, notice, error, act, member, retry } = usePortal(true, admin);
  const [tab, view] = useState("Pending"),
    [confirm, ask] = useState("");
  const rows = board?.rows || [],
    mine = rows.find((r) => r.mine);
  const reports = rows.flatMap((r) =>
    r.listings.filter((x) => x.reports?.length),
  );
  const pendingOrgs = rows.filter((r) => r.status === "Pending").length;
  const pendingListings = rows.flatMap((r) => r.listings.filter((x) => x.status === "Pending")).length;
  const pending = pendingOrgs + pendingListings;
  const visible = admin
    ? rows.filter(
        (o) =>
          tab === "All" ||
          (tab === "Reports"
            ? o.listings.some((x) => x.reports?.length)
            : o.status === "Pending" ||
              o.listings.some((x) => x.status === "Pending")),
      )
    : mine
      ? [mine]
      : [];
  function controls(o: Org, x?: Post) {
    const id = x?.id || o.id;
    const target = x || o;
    const own = o.mine && !admin;
    const action = (a: string, label: string, primary = false) => (
      <button
        type="button"
        className={primary ? "primary" : "secondary"}
        disabled={busy}
        onClick={() => {
          ask("");
          void act(a, o, x);
        }}
      >
        {label}
      </button>
    );
    if (admin && o.mine)
      return <p>{copy("Another moderator must review your submissions.")}</p>;
    return (
      <div className="actions">
        {own ? (
          confirm === id ? (
            <>
              {action(
                x ? "withdraw" : "close",
                x ? "Confirm withdrawal" : "Remove profile and listings",
              )}
              <button className="secondary" onClick={() => ask("")}>
                {copy("Cancel")}
              </button>
            </>
          ) : (
            <button className="secondary" onClick={() => ask(id)}>
              {x ? copy("Withdraw") : copy("Close organization")}
            </button>
          )
        ) : (
          <>
            {target.status === "Pending" && (
              <>
                {(!x || o.status === "Approved") &&
                  action(
                    "approve",
                    x ? "Publish listing" : "Approve organization",
                    true,
                  )}
                {action("reject", "Decline")}
              </>
            )}
            {target.status === "Approved" &&
              action("remove", x ? "Hide listing" : "Suspend organization")}
            {target.status === "Suspended" &&
              (!x || o.status === "Approved") &&
              action("restore", "Restore")}
            {!!x?.reports?.length && action("dismiss", "Dismiss reports")}
          </>
        )}
      </div>
    );
  }
  const posting = mine?.status === "Approved";
  return (
    <div className="local discover portal">
      <section className="localHero">
        <div>
          <Link to="/opportunities">
            {copy("Opportunity Hub")} <ArrowUpRight size={17} />
          </Link>
          <h1>
            {admin ? copy("Administration") : copy("Organization Portal")}
          </h1>
          <p>
            {admin
              ? copy("Review organizations, opportunities and member reports.")
              : copy(
                  "Share jobs, scholarships and accessible programmes with members.",
                )}
          </p>
        </div>
        <div className="localGraphic" aria-hidden>
          {admin ? <ShieldCheck /> : <Building2 />}
        </div>
      </section>
      {member === "loading" ? (
        <p role="status">{copy("Checking account…")}</p>
      ) : member === "unavailable" ? (
        <section className="localBox">
          <h2>{t("Account check unavailable", "खाते की जाँच उपलब्ध नहीं है")}</h2>
          <p>{t("Private review queues are hidden until your session can be checked.", "सत्र की जाँच होने तक निजी समीक्षा सूची छिपी रहेगी।")}</p>
          <button type="button" className="secondary" onClick={retry}>{t("Retry account check", "खाते की फिर जाँच करें")}</button>
        </section>
      ) : typeof member !== "object" ? (
        <section className="localBox">
          <h2>
            {admin ? copy("Staff sign-in") : copy("Represent an organization")}
          </h2>
          <p>
            {admin
              ? copy(
                  "Only moderators and administrators can review submissions.",
                )
              : copy(
                  "Sign in with your member account. Register one organization and submit opportunities after approval.",
                )}
          </p>
          <Link className="primary" to="/account">
            {copy("Sign in")}
          </Link>
        </section>
      ) : (
        <>
          <div className="actions localTools">
            <Link to={admin ? "/organizations" : "/admin"}>
              {admin ? copy("Organization Portal") : copy("Staff dashboard")}
            </Link>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void act("list")}
            >
              {copy("Refresh")}
            </button>
          </div>
          <div role="status">{busy ? copy("Updating…") : notice}</div>
          {board &&
            (admin && !board.staff ? (
              <p className="localBox">
                {copy(
                  "Staff access required. Your account cannot review submissions.",
                )}
              </p>
            ) : (
              <>
                {admin && (
                  <>
                    <section className="localBox" aria-label={t("Moderation overview", "समीक्षा सारांश")}>
                      <h2>{t("Moderation overview", "समीक्षा सारांश")}</h2>
                      <p>{t("Staff access confirmed by the organization service. Counts reflect the current review queue, not total users or verified identities.", "संस्था सेवा ने स्टाफ़ की अनुमति जाँची है। ये समीक्षा सूची की संख्याएँ हैं, कुल उपयोगकर्ता या सत्यापित पहचान नहीं।")}</p>
                      <dl className="adminOverview">
                        <div><dt>{t("Organizations awaiting review", "लंबित संस्थाएँ")}</dt><dd>{pendingOrgs}</dd></div>
                        <div><dt>{t("Opportunities awaiting review", "लंबित अवसर")}</dt><dd>{pendingListings}</dd></div>
                        <div><dt>{t("Reported listings", "रिपोर्ट की गई प्रविष्टियाँ")}</dt><dd>{reports.length}</dd></div>
                      </dl>
                      <Link className="secondary" to="/staff">{t("Verify members and review feedback", "सदस्यों की जाँच और प्रतिक्रिया समीक्षा")}</Link>
                    </section>
                    <nav className="localTabs" aria-label="Review filters">
                      {["Pending", "Reports", "All"].map((t, i) => (
                        <button
                          className="secondary"
                          key={t}
                          aria-pressed={t === tab}
                          onClick={() => view(t)}
                        >
                          {t} ({[pending, reports.length, rows.length][i]})
                        </button>
                      ))}
                    </nav>
                    <p>
                      {copy(
                        "Check the organization’s website and authority to post before approving. Suspension hides all its opportunities.",
                      )}
                    </p>
                    {!visible.length && (
                      <h2 className="localBox">
                        {copy("No entries in this view")}
                      </h2>
                    )}
                  </>
                )}
                {visible.map((o) => (
                  <section className="localBox" key={o.id}>
                    <strong>
                      {o.category} · {o.status}
                    </strong>
                    <h2>{o.name}</h2>
                    <p>{o.city}</p>
                    <a href={o.url} rel="noreferrer" target="_blank">
                      {new URL(o.url).hostname} ↗
                    </a>
                    {controls(o)}
                    {o.listings
                      .filter(
                        (x) =>
                          !admin ||
                          tab === "All" ||
                          (tab === "Reports"
                            ? x.reports?.length
                            : x.status === "Pending"),
                      )
                      .map((x) => (
                        <article className="orgPost" key={x.id}>
                          <strong>
                            {x.category} · {x.status}
                          </strong>
                          <h3>{x.title}</h3>
                          <p>{x.details}</p>
                          <p>
                            {copy("Deadline ·")} {x.until} IST{" "}
                            {x.until < today(Date.now())
                              ? copy(" · Expired")
                              : ""}
                          </p>
                          <a href={x.url} rel="noreferrer" target="_blank">
                            {x.url} ↗
                          </a>
                          {!!x.reports?.length && (
                            <p>
                              {copy("Reported ·")} {x.reports.join(", ")}
                            </p>
                          )}
                          {controls(o, x)}
                        </article>
                      ))}
                  </section>
                ))}
                {!admin && (!mine || posting || mine.status === "Declined") && (
                  <form
                    key={mine?.status}
                    className="localBox"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const f = e.currentTarget;
                      if (
                        await act(
                          posting ? "post" : "register",
                          mine,
                          undefined,
                          Object.fromEntries(new FormData(f)),
                        )
                      )
                        f.reset();
                    }}
                  >
                    <h2>
                      {posting
                        ? copy("Submit an opportunity")
                        : copy("Register your organization")}
                    </h2>
                    <p>
                      {posting
                        ? "Use a link on " +
                          new URL(mine.url).hostname +
                          ". Approved listings appear in the member hub through the deadline."
                        : copy(
                            "Use public information only. A moderator reviews your profile before you can submit listings.",
                          )}
                    </p>
                    <fieldset disabled={busy}>
                      <div className="localGrid">
                        <label>
                          {posting
                            ? copy("Opportunity title")
                            : copy("Organization name")}
                          <input
                            required
                            name={posting ? "title" : "name"}
                            maxLength={posting ? 100 : 80}
                          />
                        </label>
                        <label>
                          {posting
                            ? copy("Category")
                            : copy("Organization type")}
                          <select name="category">
                            {(posting
                              ? kinds
                              : [
                                  "NGO",
                                  "College",
                                  "Employer",
                                  "Community group",
                                ]
                            ).map((k) => (
                              <option key={k}>{k}</option>
                            ))}
                          </select>
                        </label>
                        {posting ? (
                          <label>
                            {copy("Deadline (IST)")}
                            <input
                              name="until"
                              type="date"
                              required
                              min={today(Date.now())}
                            />
                          </label>
                        ) : (
                          <label>
                            {copy("City")}
                            <input required name="city" maxLength={50} />
                          </label>
                        )}
                      </div>
                      <label>
                        {posting
                          ? copy("Application link")
                          : copy("Official website")}
                        <input
                          required
                          name="url"
                          type="url"
                          placeholder="https://"
                          maxLength={400}
                        />
                      </label>
                      {posting ? (
                        <label>
                          {copy("Details and accessibility")}
                          <textarea required name="details" maxLength={350} />
                        </label>
                      ) : (
                        <label>
                          <input type="checkbox" required />{" "}
                          {copy(
                            "I am authorized to represent this organization.",
                          )}
                        </label>
                      )}
                      <button className="primary">
                        {posting
                          ? copy("Send listing for review")
                          : copy("Request approval")}
                      </button>
                    </fieldset>
                  </form>
                )}
              </>
            ))}
        </>
      )}
      <div role="alert">{error}</div>
      {admin && typeof member === "object" && board?.staff && (
        <nav className="localBox">
          <h2>{copy("Other review queues")}</h2>
          <div className="localTabs">
            {["community", "volunteers", "equipment", "donate", "events", "map"].map(
              (p) => (
                <Link className="secondary" key={p} to={"/" + p}>
                  {p === "map"
                    ? copy("Venue reports")
                    : p[0].toUpperCase() + p.slice(1)}
                </Link>
              ),
            )}
          </div>
        </nav>
      )}
    </div>
  );
}


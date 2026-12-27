import { useCopy } from "../copy";
import { useEffect, useState, useRef, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  HandHeart,
  HeartHandshake,
  CalendarDays,
  Star,
  RefreshCw,
  Bell,
  ShieldCheck,
  Users,
  CheckCircle2,
  Send,
} from "lucide-react";
import { useMemberProfile } from "../account/useMemberProfile";
import {
  network,
  connected,
  day,
  topics,
  slots,
  specialistTasks,
  languages,
  durations,
  reportReasons,
  type SafetyReport,
  ServiceError,
  type Volunteer,
  type Help,
  type State,
} from "./api";
import "./network.css";
import { safeContinue, supportSignIn } from "../auth/continueTo";
import DemoProfiles from "../community/DemoProfiles";

type Mutate = (action: string, data?: object) => Promise<boolean>;
const labels: Record<string, string> = {
  register: "Application sent for review.",
  request: "Request shared with matching volunteers.",
  accept: "You accepted this request. You can now coordinate here.",
  cancel: "Request cancelled.",
  finish: "Waiting for the requester to confirm.",
  confirm: "Help completed. You can leave a rating.",
  rate: "Thank you for rating this volunteer.",
  approve: "Volunteer approved.",
  reject: "Application rejected.",
  pause: "New matches paused.",
  resume: "Matching resumed.",
  message: "Message sent.",
  read: "Updates marked as read.",
  reopen: "Request reopened for coordination.",
  reschedule: "Request schedule updated.",
  release: "Assignment released. The request is open for matching again.",
  report: "Safety report sent to moderation.",
  reviewReport: "Safety report marked reviewed.",
  restrictVolunteer: "Volunteer matching restricted.",
  restoreVolunteer: "Volunteer returned to application review.",
};
const fmt = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
const fields = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};

const supportChoices = [
  { topic: "Exam scribe", title: "Exam scribe support", icon: CalendarDays, description: "Arrange a volunteer who may help with an exam. Confirm eligibility and permission with your exam authority first." },
  { topic: "Travel companion", title: "Travel companion", icon: MapPin, description: "Request a companion for a planned station, campus or appointment journey. No paid booking or guaranteed transport." },
  { topic: "Digital access", title: "Everyday assistance", icon: HeartHandshake, description: "Find help with digital services or choose another category for education, equipment and events." },
];
function SupportChoices({ choose, city }: { choose?: (topic: string) => void; city?: string }) {
  return <section className="net-choices" aria-label="Choose support">
    <h2>What support do you need?</h2>
    <div className="net-grid">
      {supportChoices.map(({ topic, title, icon: Icon, description }) => (
        <article className="net-card net-choice" key={topic}>
          <span className="net-choice-icon"><Icon size={26} aria-hidden="true" /></span>
          <h3>{title}</h3><p>{description}</p>
          {choose ? <button type="button" className="secondary" onClick={() => choose(topic)}>Choose {title.toLowerCase()}</button> : <Link className="secondary" to={supportSignIn("/assistance?" + new URLSearchParams({topic, ...(city ? {city} : {})}))}>Sign in to get started <ArrowRight size={16} aria-hidden="true" /></Link>}
        </article>
      ))}
    </div>
    <p>Volunteer support only. Exam approval, identity checks and availability must be confirmed separately.</p>
  </section>;
}

function Form({
  volunteer,
  profile,
  city,
  topicHint,
  act,
  cancel,
}: {
  volunteer: boolean;
  profile?: Volunteer;
  city?: string;
  topicHint?: string;
  act: Mutate;
  cancel: () => void;
}) {
  const copy = useCopy();

  const [agree, setAgree] = useState(false);
  const [formCity, setFormCity] = useState(() => city || profile?.city || "");
  useEffect(() => { if (city) setFormCity(previous => previous || city); }, [city]);
  const [topic, setTopic] = useState(topicHint || profile?.topic || topics[0]);
  return (
    <form
      className="net-card net-form"
      onSubmit={(e) => void act(volunteer ? "register" : "request", fields(e))}
    >
      <h2>
        {volunteer
          ? copy("Your volunteer profile")
          : copy("What do you need help with?")}
      </h2>
      <p>
        {volunteer
          ? copy(
              "Your alias, city, category and time slot will be visible to members after review. Editing pauses matching until a moderator approves your changes.",
            )
          : copy(
              "Only matching volunteers can see the city, category, date, time slot and optional planning preferences. You can coordinate privately after someone accepts.",
            )}
      </p>
      {volunteer && (
        <label>
          {copy("Public alias")}
          <input
            required
            maxLength={32}
            name="alias"
            placeholder="Choose a nickname"
            defaultValue={profile?.alias}
          />
        </label>
      )}
      <div className="net-fields">
        <label>
          {copy("City")}
          <input
            name="city"
            placeholder="Kanpur"
            required
            maxLength={48}
            value={formCity}
            onChange={e => setFormCity(e.target.value)}
          />
        </label>
        <label>
          {copy("Support category")}
          <select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {!volunteer && (
          <label>
            {copy("Date")}
            <input
              type="date"
              name="day"
              required
              min={day()}
              max={day(60)}
              defaultValue={day()}
            />
          </label>
        )}
        <label>
          {copy("Time slot (IST)")}
          <select name="slot" defaultValue={profile?.slot || "Flexible"}>
            {slots.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      {!volunteer && specialistTasks[topic] && (
        <div className="net-planning">
          <h3>Plan your support</h3>
          <p>Optional preferences help volunteers decide whether they can assist. They do not guarantee availability or eligibility.</p>
          <div className="net-fields">
            {([["Task type", "task", specialistTasks[topic]], ["Preferred language", "language", languages], ["Expected duration", "duration", durations]] as const).map(([label, name, options]) => (
              <label key={name}>{label}
                <select name={name} key={topic + name} defaultValue="">
                  <option value="">Not specified</option>
                  {options.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}
      {topic === "Exam scribe" && <p className="net-utility" role="status">Check the exam authority’s scribe eligibility, registration and approval process. Do not share admit cards, exam credentials or questions here.</p>}
      {topic === "Travel companion" && <p className="net-utility" role="status">Agree on a public meeting point after matching. Do not share PNR, ticket numbers or home addresses. This is not paid transport or emergency assistance.</p>}
      <label className="net-check">
        <input
          type="checkbox"
          required
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
        />
        {copy(
          "I agree to share the details described above. I will leave out home addresses, phone numbers and medical details.",
        )}
      </label>
      <div className="net-buttons">
        <button className="primary">
          {volunteer ? copy("Submit for review") : copy("Send request")}{" "}
          <ArrowRight size={17} />
        </button>
        <button type="button" className="secondary" onClick={cancel}>
          {copy("Cancel")}
        </button>
      </div>
    </form>
  );
}
function Ticket({ r, act }: { r: Help; act: Mutate }) {
  const copy = useCopy();

  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [releaseConfirm, setReleaseConfirm] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const action = (key: string, label: string, primary = false) => (
    <button
      className={primary ? "primary" : "secondary"}
      onClick={() => void act(key, { id: r.id, revision: r.updated })}
    >
      {label}
    </button>
  );
  return (
    <article className="net-card">
      <div className="net-line">
        <span className="net-tag">{r.status}</span>
        <span>
          {r.mine
            ? copy("Your request")
            : r.assigned
              ? copy("Volunteering")
              : copy("Local match")}
        </span>
      </div>
      <h3>
        {r.topic} {copy("support")}
      </h3>
      <p className="net-meta">
        <MapPin size={16} />
        {r.city} <CalendarDays size={16} />
        {fmt(r.day)} · {r.slot}
      </p>
      {(r.task || r.language || r.duration) && (
        <dl className="net-preferences">
          {r.task && <div><dt>Task</dt><dd>{r.task}</dd></div>}
          {r.language && <div><dt>Language</dt><dd>{r.language}</dd></div>}
          {r.duration && <div><dt>Duration</dt><dd>{r.duration}</dd></div>}
        </dl>
      )}
      {r.mine && r.alias && (
        <p>
          {copy("Volunteer ·")} <strong>{r.alias}</strong>
        </p>
      )}
      {r.status === "Open" && !r.mine && (
        <p>
          {copy(
            "Accept only if you can help. The requester will see your public alias.",
          )}
        </p>
      )}
      {r.messages && (
        <div className="net-chat">
          <h4>{copy("Private coordination")}</h4>
          <p>
            {copy(
              "Choose a public meeting point. Avoid personal details. Messages clear when this request closes.",
            )}
          </p>
          {r.messages.map((m, i) => (
            <p key={i} className="net-message">
              <strong>
                {m.mine ? copy("You") : r.mine ? r.alias : copy("Requester")}
              </strong>{" "}
              · {m.body}
            </p>
          ))}
          {r.status === "Accepted" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (await act("message", { id: r.id, body: message }))
                  setMessage("");
              }}
            >
              <label>
                {copy("Message")}
                <input
                  value={message}
                  maxLength={240}
                  required
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Where and when should we meet?"
                />
              </label>
              <button className="secondary">
                <Send size={16} />
                {copy("Send message")}
              </button>
            </form>
          )}
        </div>
      )}
      {r.mine && r.status === "Open" && editingSchedule && (
        <form className="net-planning" onSubmit={async (e) => {
          const detail = fields(e);
          if (await act("reschedule", { ...detail, id: r.id, revision: r.updated })) setEditingSchedule(false);
        }}>
          <h4>Change request schedule</h4>
          <label>New date<input name="day" type="date" required min={day()} max={day(60)} defaultValue={r.day} /></label>
          <label>New time slot (IST)<select name="slot" defaultValue={r.slot}>{slots.map((slot) => <option key={slot}>{slot}</option>)}</select></label>
          <div className="net-buttons">
            <button className="primary">Save schedule</button>
            <button className="secondary" type="button" onClick={() => setEditingSchedule(false)}>Keep current schedule</button>
          </div>
        </form>
      )}
      <div className="net-buttons">
        {r.mine && r.status === "Open" && !editingSchedule && <button className="secondary" onClick={() => setEditingSchedule(true)}>Change schedule</button>}
        {r.status === "Open" &&
          !r.mine &&
          action("accept", "Accept request", true)}
        {r.assigned &&
          r.status === "Accepted" &&
          (r.day <= day() ? (
            action("finish", "Mark help provided", true)
          ) : (
            <p>{copy("Completion opens on the request date.")}</p>
          ))}
        {r.mine && r.status === "Awaiting confirmation" && (
          <>
            {action("confirm", "Confirm completion", true)}
            {action("reopen", "Still need help")}
          </>
        )}
        {r.assigned && r.status === "Accepted" && r.day >= day() && (
          releaseConfirm ? <>
            <p>Release this assignment? The requester can match with someone else, and this conversation will be cleared.</p>
            {action("release", "Confirm release")}
            <button className="secondary" onClick={() => setReleaseConfirm(false)}>Keep assignment</button>
          </> : <button className="secondary" onClick={() => setReleaseConfirm(true)}>Release assignment</button>
        )}
        {((r.mine && ["Open", "Accepted"].includes(r.status)) || (r.assigned && r.status === "Accepted" && r.day < day())) &&
          (confirm ? (
            <>
              {action("cancel", "Confirm cancellation")}
              <button className="secondary" onClick={() => setConfirm(false)}>
                {copy("Go back")}
              </button>
            </>
          ) : (
            <button className="secondary" onClick={() => setConfirm(true)}>
              {copy("Cancel request")}
            </button>
          ))}
      </div>
      {r.reportable && (
        reportOpen ? <form className="net-planning" onSubmit={async (e) => {
          const data = fields(e);
          if (await act("report", { id:r.id, revision:r.updated, reason:data.reason })) setReportOpen(false);
        }}>
          <h4>Report a safety concern</h4>
          <p>Only moderation staff and you can see this report. Private messages and medical or contact details are not included. This is not an emergency response service.</p>
          <label>Safety concern<select required name="reason" defaultValue=""><option value="" disabled>Choose a concern</option>{reportReasons.map(reason => <option key={reason}>{reason}</option>)}</select></label>
          <div className="net-buttons"><button className="primary">Send safety report</button><button className="secondary" type="button" onClick={() => setReportOpen(false)}>Close report form</button></div>
        </form> : <button className="secondary" onClick={() => setReportOpen(true)}>Report safety concern</button>
      )}
      {r.status === "Completed" &&
        (r.rating ? (
          <p>
            {copy("Rating ·")} {r.rating} / 5
          </p>
        ) : (
          r.mine && (
            <form
              onSubmit={(e) =>
                void act("rate", { id: r.id, rating: Number(fields(e).rating) })
              }
            >
              <label>
                {copy("Rate this volunteer")}
                <select required name="rating" defaultValue="">
                  <option disabled value="">
                    {copy("Choose a rating")}
                  </option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option value={n} key={n}>
                      {n} {copy("out of 5")}
                    </option>
                  ))}
                </select>
              </label>
              <button className="primary">{copy("Submit rating")}</button>
            </form>
          )
        ))}
    </article>
  );
}
function ReportCard({ report, staff, act }: { report: SafetyReport; staff: boolean; act: Mutate }) {
  const [confirm, setConfirm] = useState(false);
  const p = report.targetProfile;
  return <article className="net-card">
    <div className="net-line"><span className="net-tag">{report.status}</span><span>{report.mine ? "Your report" : "Moderation report"}</span></div>
    <h3>{report.reason}</h3>
    <p>{report.topic} · Report about {report.targetRole.toLowerCase()}</p>
    <p>{fmt(report.created)}</p>
    {staff && report.canReview && <>
      <p>Review the concern independently. A report is not proof of misconduct.</p>
      {p && <p>Volunteer profile: {p.alias} · {p.status}</p>}
      {p && (p.status === "Restricted" || ["Active", "Paused", "In review"].includes(p.status)) && (
        confirm ? <div className="net-buttons">
          <button className="secondary" onClick={async () => { if (await act(p.status === "Restricted" ? "restoreVolunteer" : "restrictVolunteer", {id:p.id, revision:p.updated, reportId:report.id})) setConfirm(false); }}>Confirm {p.status === "Restricted" ? "return to review" : "restriction"}</button>
          <button className="secondary" onClick={() => setConfirm(false)}>Go back</button>
        </div> : <button className="secondary" onClick={() => setConfirm(true)}>{p.status === "Restricted" ? "Return volunteer to application review" : "Restrict new volunteer matching"}</button>
      )}
      {report.status === "Open" && <button className="primary" onClick={() => void act("reviewReport", {id:report.id, revision:report.updated})}>Mark report reviewed</button>}
    </>}
  </article>;
}
function Person({
  p,
  act,
  edit,
}: {
  p: Volunteer;
  act: Mutate;
  edit: () => void;
}) {
  const copy = useCopy();

  return (
    <article className="net-card">
      <div className="net-line">
        <span className="net-avatar" aria-hidden="true">
          {p.alias.slice(0, 1).toUpperCase()}
        </span>
        <span className="net-tag">{p.status}</span>
      </div>
      <h3>
        {p.alias}
        {p.mine ? copy(" (you)") : ""}
      </h3>
      <p>
        {p.topic} · {p.city} · {p.slot}
      </p>
      <p className="net-meta">
        <CheckCircle2 size={17} />
        {p.completed} {copy("completed")} <Star size={16} />
        {p.average
          ? p.average + " / 5 (" + p.reviews + ")"
          : copy("No ratings yet")}
      </p>
      <div className="net-buttons">
        {p.mine ? (
          <>
            {p.status === "Restricted" ? <p>Matching is restricted. Contact support for an independent review.</p> : <button className="secondary" onClick={edit}>
              {copy("Edit registration")}
            </button>}
            {["Active", "Paused"].includes(p.status) && (
              <button
                className="secondary"
                onClick={() =>
                  void act(p.status === "Active" ? "pause" : "resume", {
                    id: p.id,
                  })
                }
              >
                {p.status === "Active"
                  ? copy("Pause matching")
                  : copy("Resume matching")}
              </button>
            )}
          </>
        ) : (
          p.status === "In review" && (
            <>
              <button
                className="primary"
                onClick={() =>
                  void act("approve", { id: p.id, revision: p.revision })
                }
              >
                {copy("Approve volunteer")}
              </button>
              <button
                className="secondary"
                onClick={() =>
                  void act("reject", { id: p.id, revision: p.revision })
                }
              >
                {copy("Reject")}
              </button>
            </>
          )
        )}
      </div>
    </article>
  );
}
function Member({ mode, city }: { mode: string; city?: string }) {
  const copy = useCopy();

  const [state, setState] = useState<State>();
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const requestQuery = new URLSearchParams(useLocation().search);
  const hint = requestQuery.get("topic") || "";
  const requestedCity = requestQuery.get("city") || "";
  const cityHint = /^[\p{L}\p{M} .\x27-]{2,48}$/u.test(requestedCity) ? requestedCity : city;
  const [topicHint, setTopicHint] = useState(topics.includes(hint) ? hint : "");
  const [form, setForm] = useState(topics.includes(hint) && mode !== "notifications"),
    [filter, setFilter] = useState("");
  const [tab, setTab] = useState(
    mode === "assistance" ? "My requests" : "Matches",
  );
  const feedback = useRef<HTMLDivElement>(null);
  const formStart = useRef<HTMLDivElement>(null);
  const volunteer = mode === "volunteers";
  const alerts = mode === "notifications";
  const self = state?.profiles.find((p) => p.mine);
  const matches = state?.requests.filter((r) => !r.mine && !r.assigned) || [];
  const active =
    state?.requests.filter(
      (r) =>
        (r.mine || r.assigned) &&
        ["Open", "Accepted", "Awaiting confirmation"].includes(r.status),
    ) || [];
  const unseen = state?.updates.filter((n) => n.unread).length || 0;
  const queue =
    state?.profiles.filter((p) => !p.mine && p.status === "In review") || [];
  async function act(action: string, data: object = {}) {
    setBusy(true);
    setError("");
    setNotice("");
    let saved = false;
    try {
      if (action !== "list") {
        await network(action, data);
        saved = true;
        setForm(false);
        setNotice(labels[action]);
        if (action === "accept") setTab("Helping");
        if (action === "release") setTab("Matches");
        if (action === "request") setTab("My requests");
        if (action === "report") setTab("Safety reports");
        if (action === "register") setTab("Registration");
        if (action === "confirm" || action === "cancel") setTab("History");
      }
      setState(await network("list"));
      return true;
    } catch (e) {
      setError(
        saved
          ? "Saved. Refresh to load the latest updates."
          : e instanceof ServiceError
            ? e.message
            : "Connection interrupted. Refresh to check the latest status.",
      );
      return saved;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void act("list");
  }, []);
  useEffect(() => {
    if (form) formStart.current?.focus();
  }, [form]);
  useEffect(() => {
    if (error || notice) feedback.current?.scrollIntoView({ block: "nearest" });
  }, [error, notice]);
  function begin() {
    setForm(true);
    setError("");
    setNotice("");
  }
  const notices = state?.updates || [];
  if (alerts && !busy && !state && !error) return null;
  const tabs = volunteer
    ? [
        "Matches",
        "Helping",
        "Registration",
        "Directory",
        "History",
        "Safety reports",
        ...(state?.staff ? ["Review queue"] : []),
      ]
    : ["My requests", "History", "Safety reports"];
  const history =
    state?.requests.filter(
      (r) =>
        (volunteer ? r.assigned : r.mine) &&
        ["Expired", "Completed", "Cancelled"].includes(r.status),
    ) || [];
  const tickets =
    tab === "History"
      ? history
      : tab === "Matches"
        ? matches
        : active.filter((r) => (volunteer ? r.assigned : r.mine));
  const people =
    tab === "Review queue"
      ? queue
      : tab === "Registration"
        ? self
          ? [self]
          : []
        : state?.profiles.filter(
            (p) =>
              p.status === "Active" &&
              (p.city + " " + p.alias + " " + p.topic)
                .toLowerCase()
                .includes(filter.trim().toLowerCase()),
          ) || [];
  const empty =
    tab === "Matches"
      ? self?.status === "Active"
        ? "No requests match your city, category and time yet."
        : "Register and get approved to receive local matches."
      : tab === "Helping"
        ? "Accepted requests will appear here."
        : tab === "My requests"
          ? "Send a request to find a volunteer near you."
          : tab === "Review queue"
            ? "No applications waiting for review."
            : tab === "Directory"
              ? "No matching volunteers yet."
              : tab === "History"
                ? "Your closed requests will appear here."
                : "Register to offer your time.";
  const feedbackBox = (
    <div ref={feedback}>
      <div role="status">{busy ? copy("Checking updates…") : notice}</div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
  if (alerts)
    return (
      <section className="network net-card">
        <h2>{copy("Assistance updates")}</h2>
        {feedbackBox}
        <div className="net-buttons">
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void act("list")}
          >
            {copy("Refresh updates")}
          </button>
          {!!unseen && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => void act("read", { seen: state?.now })}
            >
              {copy("Mark assistance updates read")}
            </button>
          )}
        </div>
        {!notices.length && !busy && !error && (
          <p>{copy("New matches and status changes will appear here.")}</p>
        )}
        {notices.map((n) => (
          <p className="net-message" key={n.id}>
            {n.unread && <strong>{copy("New ·")} </strong>}
            {n.label} · {fmt(n.time)}
          </p>
        ))}
        <div className="net-buttons">
          <Link to="/assistance">{copy("My requests")}</Link>
          <Link to="/volunteers">{copy("Volunteering")}</Link>
        </div>
      </section>
    );
  return (
    <section className="network">
      <div className="net-hero">
        <div>
          <span className="net-kicker">
            <HeartHandshake size={18} />
            {copy("Community support")}
          </span>
          <h1>
            {volunteer ? copy("Volunteer network") : copy("Request assistance")}
          </h1>
          <p>
            {volunteer
              ? copy(
                  "Offer your time for a specific task. We match requests by city, category and time slot.",
                )
              : copy(
                  "Find a volunteer for exam scribe support, travel companionship, education, equipment or digital access.",
                )}
          </p>
          <div className="net-buttons">
            <button
              className="primary"
              disabled={busy || !state || (volunteer && self?.status === "Restricted")}
              onClick={begin}
            >
              {volunteer
                ? self
                  ? copy("Edit volunteer profile")
                  : copy("Become a volunteer")
                : copy("Request help")}{" "}
              <ArrowRight size={18} />
            </button>
            <Link
              className="net-link"
              to={volunteer ? "/assistance" : "/volunteers"}
            >
              {volunteer ? copy("I need help") : copy("I can volunteer")}{" "}
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
        <img src="/campus.webp" alt="" />
      </div>
      <div className="net-line net-utility">
        <span>
          <ShieldCheck size={18} />
          {copy(
            "For planned help only. Availability and identity are not guaranteed.",
          )}
        </span>
        <div className="net-buttons">
          <Link to="/notifications">
            <Bell size={17} />
            {copy("Updates (")}
            {unseen})
          </Link>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void act("list")}
          >
            <RefreshCw size={16} />
            {copy("Refresh")}
          </button>
        </div>
      </div>
      {feedbackBox}
      {!form && state && <section className="net-overview" aria-label="Request overview">
        <button type="button" onClick={() => setTab(volunteer ? "Helping" : "My requests")}><strong>{active.filter(r => volunteer ? r.assigned : r.mine).length}</strong><span>{volunteer ? "Active assignments" : "Your active requests"}</span></button>
        <button type="button" onClick={() => setTab("History")}><strong>{history.length}</strong><span>Request history</span></button>
        <button type="button" onClick={() => setTab(volunteer ? "Matches" : "Safety reports")}><strong>{volunteer ? matches.length : (state.reports || []).length}</strong><span>{volunteer ? "Matching requests" : "Your reports"}</span></button>
      </section>}
      {!form && state && !busy && !volunteer && <SupportChoices choose={(topic) => { setTopicHint(topic); begin(); }} />}
      <fieldset disabled={busy}>
        {form ? (
          <div tabIndex={-1} ref={formStart}>
            <Form
              volunteer={volunteer}
              profile={self}
              city={cityHint}
              topicHint={topicHint}
              act={act}
              cancel={() => setForm(false)}
            />
          </div>
        ) : (
          state && (
            <>
              <nav className="net-tabs" aria-label="Assistance views">
                {tabs.map((t) => (
                  <button
                    key={t}
                    aria-pressed={t === tab}
                    onClick={() => {
                      setTab(t);
                      setError("");
                      setNotice("");
                    }}
                  >
                    {t}
                    {t === "Review queue" ? " (" + queue.length + ")" : ""}
                  </button>
                ))}
              </nav>
              <h2>{tab}</h2>
              {tab === "Directory" && (
                <label>
                  {copy("Search volunteers")}
                  <input
                    type="search"
                    placeholder="City, alias or category"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                </label>
              )}
              {tab === "Safety reports" ? (
                <div className="net-grid">
                  {(state.reports || []).map(report => <ReportCard key={report.id} report={report} staff={state.staff} act={act} />)}
                  {!state.reports?.length && <p className="net-card">No safety reports to display.</p>}
                </div>
              ) : ["Registration", "Directory", "Review queue"].includes(tab) ? (
                <div className="net-grid">
                  {people.map((p) => (
                    <Person p={p} act={act} edit={begin} key={p.id} />
                  ))}
                  {!people.length && <p className="net-card">{empty}</p>}
                </div>
              ) : (
                <div className="net-grid">
                  {tickets.map((r) => (
                    <Ticket r={r} act={act} key={r.id} />
                  ))}
                  {!tickets.length && (
                    <div className="net-card net-empty">
                      <Users size={30} />
                      <p>{empty}</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )
        )}
      </fieldset>
    </section>
  );
}
export default function Network({ mode }: { mode: string }) {
  const copy = useCopy();

  const location = useLocation();
  const resumePath = safeContinue(location.pathname + location.search);
  const guestCity = new URLSearchParams(resumePath.split("?")[1] || "").get("city") || undefined;
  const user = useMemberProfile(connected);
  if (user === "loading")
    return <p role="status">{copy("Opening support network…")}</p>;
  if (user === "unavailable")
    return (
      <p role="alert">
        {copy("Could not load your profile.")}{" "}
        <Link to="/account">{copy("Check sign-in")}</Link>
      </p>
    );
  if (user === "guest") {
    if (mode === "notifications") return null;
    const volunteer = mode === "volunteers";
    return (
      <section className="network">
        <div className="net-hero">
          <div>
            <span className="net-kicker">
              <HandHeart size={18} />
              {copy("Community support")}
            </span>
            <h1>
              {volunteer
                ? copy("Volunteer network")
                : copy("Request assistance")}
            </h1>
            <p>
              {volunteer
                ? copy(
                    "Share your time with someone in your city. Choose a support category and when you’re free.",
                  )
                : copy(
                    "Find a local volunteer for an exam, planned trip, an event, a course or help with technology.",
                  )}
            </p>
            <div className="net-buttons">
              <Link className="primary" to={supportSignIn(resumePath)}>
                {volunteer
                  ? copy("Sign in to volunteer")
                  : copy("Sign in to request help")}{" "}
                <ArrowRight size={17} />
              </Link>
              <Link
                className="net-link"
                to={volunteer ? "/assistance" : "/volunteers"}
              >
                {volunteer ? copy("I need help") : copy("I can volunteer")}{" "}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
          <img
            src="/campus.webp"
            alt="Two students planning their route on campus"
          />
        </div>
        {!volunteer && <SupportChoices city={guestCity} />}
        <h2>{copy("How it works")}</h2>
        <div className="net-grid net-steps">
          {(volunteer
            ? [
                [
                  "Set your preferences",
                  "Choose your city, availability and one category. A moderator reviews your profile.",
                ],
                [
                  "Accept a match",
                  "View matching requests and coordinate privately after accepting.",
                ],
                [
                  "Track your impact",
                  "See completed requests and ratings in your history.",
                ],
              ]
            : [
                [
                  "Plan your request",
                  "Choose a city, category, date and time. Leave out personal details.",
                ],
                [
                  "Meet your match",
                  "Once a volunteer accepts, agree on next steps in private messages.",
                ],
                [
                  "Confirm and rate",
                  "Confirm the help you received and rate the experience.",
                ],
              ]
          ).map(([t, d], i) => (
            <article className="net-card" key={t}>
              <span className="net-avatar">{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
        {volunteer && <DemoProfiles volunteersOnly initiallyOpen />}
        <p className="net-utility">
          {copy(
            "For planned, non-emergency support. Volunteer availability and identity are not guaranteed.",
          )}
        </p>
      </section>
    );
  }
  return (
    <>
      <Member key={mode + location.search} mode={mode} city={user.profile?.city} />
      {mode === "volunteers" && <DemoProfiles volunteersOnly />}
    </>
  );
}



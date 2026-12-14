import { useEffect, useState, useRef, type FormEvent } from "react";
import { Link } from "react-router-dom";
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
  ServiceError,
  type Volunteer,
  type Help,
  type State,
} from "./api";
import "./network.css";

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

function Form({
  volunteer,
  profile,
  city,
  act,
  cancel,
}: {
  volunteer: boolean;
  profile?: Volunteer;
  city?: string;
  act: Mutate;
  cancel: () => void;
}) {
  const [agree, setAgree] = useState(false);
  return (
    <form
      className="net-card net-form"
      onSubmit={(e) => void act(volunteer ? "register" : "request", fields(e))}
    >
      <h2>
        {volunteer ? "Your volunteer profile" : "What do you need help with?"}
      </h2>
      <p>
        {volunteer
          ? "Your alias, city, category and time slot will be visible to members after review. Editing pauses matching until a moderator approves your changes."
          : "Only matching volunteers can see the city, category, date and time slot. You can share more after someone accepts."}
      </p>
      {volunteer && (
        <label>
          Public alias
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
          City
          <input
            name="city"
            placeholder="Kanpur"
            required
            maxLength={48}
            defaultValue={profile?.city || city}
          />
        </label>
        <label>
          Support category
          <select name="topic" defaultValue={profile?.topic}>
            {topics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {!volunteer && (
          <label>
            Date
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
          Time slot (IST)
          <select name="slot" defaultValue={profile?.slot || "Flexible"}>
            {slots.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="net-check">
        <input
          type="checkbox"
          required
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
        />
        I agree to share the details described above. I will leave out home
        addresses, phone numbers and medical details.
      </label>
      <div className="net-buttons">
        <button className="primary">
          {volunteer ? "Submit for review" : "Send request"}{" "}
          <ArrowRight size={17} />
        </button>
        <button type="button" className="secondary" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
function Ticket({ r, act }: { r: Help; act: Mutate }) {
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const action = (key: string, label: string, primary = false) => (
    <button
      className={primary ? "primary" : "secondary"}
      onClick={() => void act(key, { id: r.id })}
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
            ? "Your request"
            : r.assigned
              ? "Volunteering"
              : "Local match"}
        </span>
      </div>
      <h3>{r.topic} support</h3>
      <p className="net-meta">
        <MapPin size={16} />
        {r.city} <CalendarDays size={16} />
        {fmt(r.day)} · {r.slot}
      </p>
      {r.mine && r.alias && (
        <p>
          Volunteer · <strong>{r.alias}</strong>
        </p>
      )}
      {r.status === "Open" && !r.mine && (
        <p>
          Accept only if you can help. The requester will see your public alias.
        </p>
      )}
      {r.messages && (
        <div className="net-chat">
          <h4>Private coordination</h4>
          <p>
            Choose a public meeting point. Avoid personal details. Messages
            clear when this request closes.
          </p>
          {r.messages.map((m, i) => (
            <p key={i} className="net-message">
              <strong>{m.mine ? "You" : r.mine ? r.alias : "Requester"}</strong>{" "}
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
                Message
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
                Send message
              </button>
            </form>
          )}
        </div>
      )}
      <div className="net-buttons">
        {r.status === "Open" &&
          !r.mine &&
          action("accept", "Accept request", true)}
        {r.assigned &&
          r.status === "Accepted" &&
          (r.day <= day() ? (
            action("finish", "Mark help provided", true)
          ) : (
            <p>Completion opens on the request date.</p>
          ))}
        {r.mine && r.status === "Awaiting confirmation" && (
          <>
            {action("confirm", "Confirm completion", true)}
            {action("reopen", "Still need help")}
          </>
        )}
        {((r.mine && r.status === "Open") || r.status === "Accepted") &&
          (confirm ? (
            <>
              {action("cancel", "Confirm cancellation")}
              <button className="secondary" onClick={() => setConfirm(false)}>
                Go back
              </button>
            </>
          ) : (
            <button className="secondary" onClick={() => setConfirm(true)}>
              Cancel request
            </button>
          ))}
      </div>
      {r.status === "Completed" &&
        (r.rating ? (
          <p>Rating · {r.rating} / 5</p>
        ) : (
          r.mine && (
            <form
              onSubmit={(e) =>
                void act("rate", { id: r.id, rating: Number(fields(e).rating) })
              }
            >
              <label>
                Rate this volunteer
                <select required name="rating" defaultValue="">
                  <option disabled value="">
                    Choose a rating
                  </option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option value={n} key={n}>
                      {n} out of 5
                    </option>
                  ))}
                </select>
              </label>
              <button className="primary">Submit rating</button>
            </form>
          )
        ))}
    </article>
  );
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
        {p.mine ? " (you)" : ""}
      </h3>
      <p>
        {p.topic} · {p.city} · {p.slot}
      </p>
      <p className="net-meta">
        <CheckCircle2 size={17} />
        {p.completed} completed <Star size={16} />
        {p.average ? p.average + " / 5 (" + p.reviews + ")" : "No ratings yet"}
      </p>
      <div className="net-buttons">
        {p.mine ? (
          <>
            <button className="secondary" onClick={edit}>
              Edit registration
            </button>
            {["Active", "Paused"].includes(p.status) && (
              <button
                className="secondary"
                onClick={() =>
                  void act(p.status === "Active" ? "pause" : "resume", {
                    id: p.id,
                  })
                }
              >
                {p.status === "Active" ? "Pause matching" : "Resume matching"}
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
                Approve volunteer
              </button>
              <button
                className="secondary"
                onClick={() =>
                  void act("reject", { id: p.id, revision: p.revision })
                }
              >
                Reject
              </button>
            </>
          )
        )}
      </div>
    </article>
  );
}
function Member({ mode, city }: { mode: string; city?: string }) {
  const [state, setState] = useState<State>();
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [form, setForm] = useState(false),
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
        if (action === "request") setTab("My requests");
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
        ...(state?.staff ? ["Review queue"] : []),
      ]
    : ["My requests", "History"];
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
      <div role="status">{busy ? "Checking updates…" : notice}</div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
  if (alerts)
    return (
      <section className="network net-card">
        <h2>Assistance updates</h2>
        {feedbackBox}
        <div className="net-buttons">
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void act("list")}
          >
            Refresh updates
          </button>
          {!!unseen && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => void act("read", { seen: state?.now })}
            >
              Mark assistance updates read
            </button>
          )}
        </div>
        {!notices.length && !busy && !error && (
          <p>New matches and status changes will appear here.</p>
        )}
        {notices.map((n) => (
          <p className="net-message" key={n.id}>
            {n.unread && <strong>New · </strong>}
            {n.label} · {fmt(n.time)}
          </p>
        ))}
        <div className="net-buttons">
          <Link to="/assistance">My requests</Link>
          <Link to="/volunteers">Volunteering</Link>
        </div>
      </section>
    );
  return (
    <section className="network">
      <div className="net-hero">
        <div>
          <span className="net-kicker">
            <HeartHandshake size={18} />
            Community support
          </span>
          <h1>{volunteer ? "Volunteer network" : "Request assistance"}</h1>
          <p>
            {volunteer
              ? "Offer your time for a specific task. We match requests by city, category and time slot."
              : "Find a volunteer for travel, education, events, equipment or digital access."}
          </p>
          <div className="net-buttons">
            <button
              className="primary"
              disabled={busy || !state}
              onClick={begin}
            >
              {volunteer
                ? self
                  ? "Edit volunteer profile"
                  : "Become a volunteer"
                : "Request help"}{" "}
              <ArrowRight size={18} />
            </button>
            <Link
              className="net-link"
              to={volunteer ? "/assistance" : "/volunteers"}
            >
              {volunteer ? "I need help" : "I can volunteer"}{" "}
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
        <img src="/campus.webp" alt="" />
      </div>
      <div className="net-line net-utility">
        <span>
          <ShieldCheck size={18} />
          For planned help only. Availability and identity are not guaranteed.
        </span>
        <div className="net-buttons">
          <Link to="/notifications">
            <Bell size={17} />
            Updates ({unseen})
          </Link>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void act("list")}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>
      {feedbackBox}
      <fieldset disabled={busy}>
        {form ? (
          <div tabIndex={-1} ref={formStart}>
            <Form
              volunteer={volunteer}
              profile={self}
              city={city}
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
                  Search volunteers
                  <input
                    type="search"
                    placeholder="City, alias or category"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                </label>
              )}
              {["Registration", "Directory", "Review queue"].includes(tab) ? (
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
  const user = useMemberProfile(connected);
  if (user === "loading") return <p role="status">Opening support network…</p>;
  if (user === "unavailable")
    return (
      <p role="alert">
        Could not load your profile. <Link to="/account">Check sign-in</Link>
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
              Community support
            </span>
            <h1>{volunteer ? "Volunteer network" : "Request assistance"}</h1>
            <p>
              {volunteer
                ? "Share your time with someone in your city. Choose a support category and when you’re free."
                : "Find a local volunteer for a planned trip, an event, a course or help with technology."}
            </p>
            <div className="net-buttons">
              <Link className="primary" to="/account">
                {volunteer ? "Sign in to volunteer" : "Sign in to request help"}{" "}
                <ArrowRight size={17} />
              </Link>
              <Link
                className="net-link"
                to={volunteer ? "/assistance" : "/volunteers"}
              >
                {volunteer ? "I need help" : "I can volunteer"}{" "}
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
          <img
            src="/campus.webp"
            alt="Two students planning their route on campus"
          />
        </div>
        <h2>How it works</h2>
        <div className="net-grid">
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
              <span className="net-avatar">0{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
        <p className="net-utility">
          For planned, non-emergency support. Volunteer availability and
          identity are not guaranteed.
        </p>
      </section>
    );
  }
  return <Member mode={mode} city={user.profile?.city} />;
}

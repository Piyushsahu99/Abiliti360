import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  MapPin,
  CalendarDays,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Check,
  Minus,
  Search,
} from "lucide-react";
import { useMemberProfile } from "../account/useMemberProfile";
import { features } from "./catalog";
import { Discovery } from "./Discovery";
import { send, ServiceError, type Row, type Board } from "./service";
import "./local.css";

export default function Local({ map }: { map: boolean }) {
  const member = useMemberProfile(true);
  const [params] = useSearchParams();
  const demo =
    params.has("demo") ||
    params.has("event") ||
    params.has("saved") ||
    params.has("place");
  const path = map ? "/map" : "/events";
  if (demo)
    return (
      <>
        <Link className="secondary" to={path}>
          Back to member listings
        </Link>
        <Discovery map={map} />
      </>
    );
  return (
    <div className="discover local">
      <section className="localHero">
        <div>
          <Link to={map ? "/events" : "/map"}>
            {map ? <CalendarDays /> : <MapPin />}
            {map ? "Events and Camps" : "Accessibility Map"}{" "}
            <ArrowUpRight size={16} />
          </Link>
          <h1>{map ? "Accessibility Map" : "Events and Camps"}</h1>
          <p>
            {map
              ? "Check what visitors found at public venues, from step-free entrances to accessible parking."
              : "Find local workshops, job fairs and equipment camps. Check the venue before you travel."}
          </p>
        </div>
        <div className="localGraphic" aria-hidden="true">
          {map ? <MapPin /> : <CalendarDays />}
        </div>
      </section>
      {typeof member === "object" ? (
        <Listings map={map} />
      ) : member === "loading" ? (
        <p role="status">Loading listings…</p>
      ) : (
        <section className="localBox">
          <h2>
            {map ? "Share a recent visit" : "Discover events in your city"}
          </h2>
          <p>
            {member === "unavailable" ? "We couldn’t check your session. " : ""}
            Sign in to browse community listings or submit{" "}
            {map ? "an access report" : "an event"} for review.
          </p>
          <Link className="primary" to="/account">
            Sign in <ArrowUpRight size={18} />
          </Link>
        </section>
      )}
      <Link className="sampleLink" to={path + "?demo"}>
        Explore fictional examples
      </Link>
    </div>
  );
}

function Listings({ map }: { map: boolean }) {
  const [data, setData] = useState<Board>(),
    [busy, wait] = useState(false),
    [notice, say] = useState(""),
    [error, warn] = useState(""),
    [form, open] = useState(false),
    [tab, view] = useState("Browse"),
    [filter, search] = useState(""),
    [access, select] = useState(""),
    [confirm, ask] = useState("");
  const kind = map ? "map" : "events";
  async function act(action: string, values: object = {}) {
    wait(true);
    warn("");
    say("");
    let saved = false;
    try {
      if (action !== "list") {
        await send(action, { kind, ...values });
        saved = true;
        ask("");
        open(false);
        if (action === "submit") {
          view("My submissions");
          search("");
          select("");
        }
        say(
          action === "submit"
            ? "Submitted for moderator review."
            : action === "approve"
              ? "Published to members."
              : action === "reject"
                ? "Submission declined."
                : "Listing removed.",
        );
      }
      setData(await send("list", { kind }));
    } catch (e) {
      warn(
        saved
          ? "Saved. Refresh to see your changes."
          : e instanceof ServiceError
            ? e.message
            : "Could not load listings. Please refresh.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void act("list");
  }, []);
  const rows = data?.rows || [];
  const queue = rows.filter((r) => r.status === "Pending" && !r.mine);
  const visible =
    tab === "Review"
      ? queue
      : tab === "My submissions"
        ? rows.filter((r) => r.mine)
        : rows.filter(
            (r) =>
              r.status === "Published" &&
              (map || r.day >= data!.today) &&
              [r.venue, r.city, r.area, r.title, r.organizer]
                .join(" ")
                .toLowerCase()
                .includes(filter.trim().toLowerCase()) &&
              (!access || r.access[features.indexOf(access)] === "Yes"),
          );
  const add = map ? "Report a venue" : "Share an event";
  function change(action: string, r: Row) {
    void act(action, { id: r.id, version: r.version });
  }
  return (
    <>
      <div className="actions localTools">
        <button
          disabled={busy || !data}
          className="primary"
          onClick={() => {
            open(!form);
            say("");
            warn("");
          }}
        >
          {form ? (
            "Close form"
          ) : (
            <>
              <Plus size={18} />
              {add}
            </>
          )}
        </button>
        <button
          disabled={busy}
          className="secondary"
          onClick={() => void act("list")}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
      <div role="status">{busy ? "Updating…" : notice}</div>
      {form ? (
        <form
          className="localBox"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void act("submit", {
              ...Object.fromEntries(d),
              access: d.getAll("access"),
            });
          }}
        >
          <h2>{add}</h2>
          <p>
            Use public venue details only. Leave out personal names, contact
            details and links. Reviewed entries are visible to signed-in
            members.
          </p>
          <fieldset disabled={busy}>
            <div className="localGrid">
              {!map && (
                <>
                  <label>
                    Event name
                    <input name="title" required maxLength={90} />
                  </label>
                  <label>
                    Organising group
                    <input name="organizer" required maxLength={80} />
                  </label>
                </>
              )}
              <label>
                Venue
                <input name="venue" required maxLength={100} />
              </label>
              <label>
                Locality
                <input name="area" required maxLength={90} />
              </label>
              <label>
                City
                <input name="city" required maxLength={50} />
              </label>
              <label>
                {map ? "Visit date" : "Event date"}
                <input
                  type="date"
                  name="day"
                  required
                  min={map ? undefined : data?.today}
                  max={map ? data?.today : undefined}
                />
              </label>
              {!map && (
                <label>
                  Start time (IST)
                  <input type="time" name="time" required />
                </label>
              )}
            </div>
            <h3>Venue access</h3>
            <div className="localGrid">
              {features.map((f) => (
                <label key={f}>
                  {f}
                  <select name="access" defaultValue="Unknown">
                    {["Unknown", "Yes", "No"].map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <label>
              {map ? "What did you observe?" : "What should visitors know?"}
              <textarea required name="note" maxLength={350} rows={3} />
            </label>
            <button className="primary">Submit for review</button>
          </fieldset>
        </form>
      ) : (
        <>
          <nav className="localTabs" aria-label="Listings">
            {[
              "Browse",
              "My submissions",
              ...(data?.staff ? ["Review"] : []),
            ].map((t) => (
              <button
                className="secondary"
                aria-pressed={tab === t}
                key={t}
                onClick={() => {
                  view(t);
                  ask("");
                  say("");
                  warn("");
                }}
              >
                {t === "Review" ? "Review (" + queue.length + ")" : t}
              </button>
            ))}
          </nav>
          {tab === "Browse" && (
            <div className="localBox localGrid">
              <label>
                <Search size={15} /> Search
                <input
                  type="search"
                  placeholder={
                    map ? "City, area or venue" : "City, event or venue"
                  }
                  value={filter}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <label>
                Venue access
                <select value={access} onChange={(e) => select(e.target.value)}>
                  <option value="">All features</option>
                  {features.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {data && (
            <p>
              {map
                ? "Member observations can change. Confirm access with the venue."
                : "Dates and times are in India. Confirm details with the organiser. Listings do not reserve a seat."}
            </p>
          )}
          {data && !visible.length && (
            <section className="localBox">
              <h2>
                {tab === "Review"
                  ? "All caught up"
                  : tab === "My submissions"
                    ? "No submissions yet"
                    : filter || access
                      ? "No matching listings"
                      : map
                        ? "No published reports yet"
                        : "No upcoming events yet"}
              </h2>
              <p>
                {tab === "Review"
                  ? "New submissions will appear here."
                  : filter || access
                    ? "Try another city or access feature."
                    : "Use “" + add + "” to contribute."}
              </p>
            </section>
          )}
          <div className="eventGrid">
            {visible.map((r) => (
              <article className="localBox" key={r.id}>
                <strong>
                  {map ? "Visited " : ""}
                  {new Date(r.day + "T00:00:00Z").toLocaleDateString("en-IN", {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })}
                  {!map && " · " + r.time + " IST"}
                </strong>
                <h2>{map ? r.venue : r.title}</h2>
                {!map && (
                  <p>
                    {r.organizer} · {r.venue}
                  </p>
                )}
                <p>
                  {r.area}, {r.city}
                </p>
                <p>{r.note}</p>
                <div className="localFeatures">
                  {features.map((f, i) => (
                    <span key={f}>
                      {r.access[i] === "Yes" ? (
                        <Check size={15} />
                      ) : (
                        <Minus size={15} />
                      )}{" "}
                      {f} · {r.access[i]}
                    </span>
                  ))}
                </div>
                <a
                  href={
                    "https://www.google.com/maps/search/?api=1&query=" +
                    encodeURIComponent(
                      [r.venue, r.area, r.city, "India"].join(", "),
                    )
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Find venue on Google Maps <ArrowUpRight size={16} />
                </a>
                {tab !== "Browse" && <strong>{r.status}</strong>}
                {tab === "Review" ? (
                  <div className="actions">
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => change("approve", r)}
                    >
                      Approve
                    </button>
                    <button
                      disabled={busy}
                      className="secondary"
                      onClick={() => change("reject", r)}
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  (r.mine || data?.staff) && (
                    <div className="actions">
                      {confirm === r.id ? (
                        <>
                          <button
                            disabled={busy}
                            className="secondary"
                            onClick={() => change("remove", r)}
                          >
                            Confirm removal
                          </button>
                          <button onClick={() => ask("")}>Keep listing</button>
                        </>
                      ) : (
                        <button className="secondary" onClick={() => ask(r.id)}>
                          Remove
                        </button>
                      )}
                    </div>
                  )
                )}
              </article>
            ))}
          </div>
        </>
      )}
      <div role="alert">{error}</div>
    </>
  );
}

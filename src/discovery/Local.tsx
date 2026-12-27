import { useCopy } from "../copy";
import { useEffect, useState, useRef } from "react";
import TravelPlanner, { PublicMap, pointFor, distanceKm, mapsDirections, mapsSearch, venueTypes } from "./TravelPlanner";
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
  const copy = useCopy();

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
          {copy("Back to member listings")}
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
            {map ? copy("Events and Camps") : copy("Accessibility Map")}{" "}
            <ArrowUpRight size={16} />
          </Link>
          <h1>{map ? copy("Accessibility Map") : copy("Events and Camps")}</h1>
          <p>
            {map
              ? copy(
                  "Check what visitors found at public venues, from step-free entrances to accessible parking.",
                )
              : copy(
                  "Find local workshops, job fairs and equipment camps. Check the venue before you travel.",
                )}
          </p>
        </div>
        <div className="localGraphic" aria-hidden="true">
          {map ? <MapPin /> : <CalendarDays />}
        </div>
      </section>
      {map && <TravelPlanner showMap={typeof member !== "object"} />}
      {typeof member === "object" ? (
        <Listings map={map} />
      ) : member === "loading" ? (
        <p role="status">{copy("Loading listings…")}</p>
      ) : (
        <section className="localBox">
          <h2>
            {map
              ? copy("Share a recent visit")
              : copy("Discover events in your city")}
          </h2>
          <p>
            {member === "unavailable"
              ? copy("We couldn’t check your session. ")
              : ""}
            {copy("Sign in to browse community listings or submit")}{" "}
            {map ? copy("an access report") : copy("an event")}{" "}
            {copy("for review.")}
          </p>
          <Link className="primary" to="/account">
            {copy("Sign in")} <ArrowUpRight size={18} />
          </Link>
        </section>
      )}
      <Link className="sampleLink" to={path + "?demo"}>
        {copy("Explore fictional examples")}
      </Link>
    </div>
  );
}

function Listings({ map }: { map: boolean }) {
  const copy = useCopy();

  const [data, setData] = useState<Board>(),
    [busy, wait] = useState(false),
    [notice, say] = useState(""),
    [error, warn] = useState(""),
    [form, open] = useState(false),
    [tab, view] = useState("Browse"),
    [filter, search] = useState(""),
    [access, select] = useState(""),
    [confirm, ask] = useState("");
  const [venueType, setVenueType] = useState("");
  const [origin, setOrigin] = useState<{latitude:number;longitude:number}>();
  const [locationStatus, setLocationStatus] = useState("");
  const locationAttempt = useRef(0);
  useEffect(() => () => { locationAttempt.current++; }, []);
  function locate() {
    const attempt = ++locationAttempt.current;
    if (!navigator.geolocation) { setLocationStatus("Location unavailable. Search by city instead."); return; }
    setLocationStatus("Requesting your location…");
    navigator.geolocation.getCurrentPosition(({coords}) => {
      if (attempt !== locationAttempt.current) return;
      setOrigin({latitude:coords.latitude,longitude:coords.longitude});
      setLocationStatus("Distance sorting is on. Your location stays in this page.");
    }, () => {
      if (attempt === locationAttempt.current) setLocationStatus("Location unavailable or denied. Search by city instead.");
    }, {enableHighAccuracy:false, timeout:10000, maximumAge:60000});
  }
  function clearLocation() { locationAttempt.current++; setOrigin(undefined); setLocationStatus("Location cleared."); }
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
          setVenueType("");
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
              (!access || r.access[features.indexOf(access)] === "Yes") &&
              (!map || !venueType || (r.venueType || "Other public venue") === venueType),
          );
  const sorted = map && origin && tab === "Browse" ? [...visible].sort((a,b)=>{
    const pa=pointFor(a), pb=pointFor(b);
    return (pa ? distanceKm(origin,pa) : Infinity) - (pb ? distanceKm(origin,pb) : Infinity) || 0;
  }) : visible;
  const pins = sorted.flatMap(row=>{const pin=pointFor(row);return pin ? [pin] : [];});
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
          {copy("Refresh")}
        </button>
      </div>
      <div role="status">{busy ? copy("Updating…") : notice}</div>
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
            {copy(
              "Use public venue details only. Leave out personal names, contact details and links. Reviewed entries are visible to signed-in members.",
            )}
          </p>
          <fieldset disabled={busy}>
            <div className="localGrid">
              {!map && (
                <>
                  <label>
                    {copy("Event name")}
                    <input name="title" required maxLength={90} />
                  </label>
                  <label>
                    {copy("Organising group")}
                    <input name="organizer" required maxLength={80} />
                  </label>
                </>
              )}
              <label>
                {copy("Venue")}
                <input name="venue" required maxLength={100} />
              </label>
              <label>
                {copy("Locality")}
                <input name="area" required maxLength={90} />
              </label>
              <label>
                {copy("City")}
                <input name="city" required maxLength={50} />
              </label>
              <label>
                {map ? copy("Visit date") : copy("Event date")}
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
                  {copy("Start time (IST)")}
                  <input type="time" name="time" required />
                </label>
              )}
            </div>
            {map && <div className="travel-map-panel">
              <h3>Public venue pin (optional)</h3>
              <p>Enter the public venue's map coordinates, never your live location or a home address. Copy them from an existing public map listing. A moderator reviews submissions before publication.</p>
              <label>Venue type<select aria-label="Venue type" name="venueType" defaultValue=""><option value="">Not specified</option>{venueTypes.map(type=><option key={type}>{type}</option>)}</select></label>
              <div className="localGrid">
                <label>Venue latitude<input name="latitude" type="text" inputMode="decimal" maxLength={12} placeholder="26.0000" /></label>
                <label>Venue longitude<input name="longitude" type="text" inputMode="decimal" maxLength={12} placeholder="80.0000" /></label>
              </div>
              <label className="travel-map-actions"><input style={{width:"1.25rem",minHeight:"1.25rem",margin:0}} type="checkbox" name="publicPinConsent" value="yes" />I confirm the coordinates identify a public venue, not a person's location.</label>
            </div>}
            <h3>{copy("Venue access")}</h3>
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
              {map
                ? copy("What did you observe?")
                : copy("What should visitors know?")}
              <textarea required name="note" maxLength={350} rows={3} />
            </label>
            <button className="primary">{copy("Submit for review")}</button>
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
                <Search size={15} /> {copy("Search")}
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
                {copy("Venue access")}
                <select value={access} onChange={(e) => select(e.target.value)}>
                  <option value="">{copy("All features")}</option>
                  {features.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              {map && <label>Venue type<select aria-label="Venue type" value={venueType} onChange={e=>setVenueType(e.target.value)}><option value="">All types</option>{venueTypes.map(type=><option key={type}>{type}</option>)}</select></label>}
            </div>
          )}
          {map && tab === "Browse" && <>
            <section className="travel-map-panel" aria-label="Nearby venue distance">
              <h3>Find nearby reported venues</h3>
              <p>Optional device location is used only to sort published public pins by straight-line distance. It is never sent to the server, shared with members, or stored.</p>
              <div className="travel-map-actions">
                <button type="button" className="secondary" onClick={locate}>Use my location to sort</button>
                <button type="button" className="secondary" onClick={clearLocation}>Clear location</button>
              </div>
              <p role="status">{locationStatus}</p>
            </section>
            <PublicMap points={pins}/>
          </>}
          {data && (
            <p>
              {map
                ? copy(
                    "Member observations can change. Confirm access with the venue.",
                  )
                : copy(
                    "Dates and times are in India. Confirm details with the organiser. Listings do not reserve a seat.",
                  )}
            </p>
          )}
          {data && !visible.length && (
            <section className="localBox">
              <h2>
                {tab === "Review"
                  ? copy("All caught up")
                  : tab === "My submissions"
                    ? copy("No submissions yet")
                    : filter || access || venueType
                      ? copy("No matching listings")
                      : map
                        ? copy("No published reports yet")
                        : copy("No upcoming events yet")}
              </h2>
              <p>
                {tab === "Review"
                  ? copy("New submissions will appear here.")
                  : filter || access || venueType
                    ? copy("Try another city or access feature.")
                    : "Use “" + add + "” to contribute."}
              </p>
            </section>
          )}
          <div className="eventGrid">
            {sorted.map((r) => (
              <article className="localBox" key={r.id}>
                <strong>
                  {map ? copy("Visited ") : ""}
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
                {map && r.venueType && <p>{r.venueType}</p>}
                {map && origin && pointFor(r) && <p>Approx. {distanceKm(origin,pointFor(r)!).toFixed(1)} km straight-line distance</p>}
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
                    mapsSearch(pointFor(r) ? r.latitude+","+r.longitude : [r.venue,r.area,r.city,"India"].join(", "))
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {copy("Find venue on Google Maps")} <ArrowUpRight size={16} />
                </a>
                {map && tab === "Browse" && <div className="travel-map-actions">
                  <a href={mapsDirections(pointFor(r) ? r.latitude+","+r.longitude : [r.venue,r.area,r.city,"India"].join(", "))} target="_blank" rel="noreferrer">Directions <ArrowUpRight size={16}/></a>
                  <Link to={"/assistance?"+new URLSearchParams({topic:"Travel companion",city:r.city})}>Request companion in {r.city}</Link>
                </div>}
                {map && tab === "Review" && pointFor(r) && <p>Public pin: {r.latitude}, {r.longitude} — verify against the venue before approving.</p>}
                {tab !== "Browse" && <strong>{r.status}</strong>}
                {tab === "Review" ? (
                  <div className="actions">
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => change("approve", r)}
                    >
                      {copy("Approve")}
                    </button>
                    <button
                      disabled={busy}
                      className="secondary"
                      onClick={() => change("reject", r)}
                    >
                      {copy("Decline")}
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
                            {copy("Confirm removal")}
                          </button>
                          <button onClick={() => ask("")}>
                            {copy("Keep listing")}
                          </button>
                        </>
                      ) : (
                        <button className="secondary" onClick={() => ask(r.id)}>
                          {copy("Remove")}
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

import { useCopy } from "../copy";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bookmark, MapPin, CalendarDays, CheckCircle2 } from "lucide-react";
import { cities, events, features, places } from "./catalog";
import { Dialog } from "../Dialog";
import "./discovery.css";

type Place = (typeof places)[number];
const answers = ["Available", "Blocked or missing", "Unsure"];
type Data = { saved: number[]; reviews: Record<number, string[]> };
const key = "abiliti360.discovery.v1";
export function read() {
  const blank: Data = { saved: [], reviews: {} };
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { data: blank, error: false };
    const data: Data = JSON.parse(raw);
    if (
      Array.isArray(data.saved) &&
      data.saved.every((id) => Number.isInteger(id) && events[id]) &&
      data.reviews &&
      typeof data.reviews === "object" &&
      !Array.isArray(data.reviews) &&
      Object.entries(data.reviews).every(
        ([id, row]) =>
          places[Number(id)] &&
          Array.isArray(row) &&
          row.length === features.length &&
          row.every((v) => answers.includes(v)),
      )
    )
      return { data, error: false };
  } catch {}
  return { data: blank, error: true };
}
function Select({
  label,
  options,
  value,
  set,
}: {
  label: string;
  options: string[];
  value: string;
  set: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
function Review({
  place,
  previous,
  close,
  save,
}: {
  place: Place;
  previous?: string[];
  close: () => void;
  save: (values: string[]) => void;
}) {
  const copy = useCopy();

  const [values, set] = useState(previous ?? features.map(() => "Unsure"));
  return (
    <Dialog title="Review access" close={close}>
      <p>
        {place.name} {copy("· Private demo on this device.")}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(values);
        }}
      >
        {features.map((f, i) => (
          <Select
            key={f}
            label={f}
            options={answers}
            value={values[i]}
            set={(v) => set(values.map((old, j) => (i === j ? v : old)))}
          />
        ))}
        <button className="primary">{copy("Save review")}</button>
      </form>
    </Dialog>
  );
}
function Diagram({
  matches,
  select,
}: {
  matches: Place[];
  select: (p: Place) => void;
}) {
  const copy = useCopy();

  return (
    <section className="localBox">
      <h2>{copy("Neighbourhood sketch")}</h2>
      <p>
        {copy(
          "Demo only · Distances from the central square. Do not use for travel.",
        )}
      </p>
      <div className="sketch">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="#97d9b8" d="M0 0H40L20 42H0ZM66 100L83 60H100V100Z" />
          <path
            stroke="#87c3ec"
            strokeWidth="9"
            fill="none"
            d="M83 -5Q48 30 80 66T75 108"
          />
          <g stroke="white" fill="none" strokeWidth="4">
            <path d="M-2 30L105 13M28 -4L32 105M-2 59L110 60M-2 87L105 74M50 -5L50 105M-1 7L106 99M92 -5L56 110" />
          </g>
        </svg>
        <span className="origin" aria-hidden="true" />
        {matches.map((p) => (
          <button
            key={p.id}
            style={{ left: p.x + "%", top: p.y + "%" }}
            aria-label={(p.id % 6) + 1 + ". View " + p.name}
            onClick={() => select(p)}
          >
            {(p.id % 6) + 1}
          </button>
        ))}
      </div>
      <p>{copy("■ Central square · Choose a number or use the place list.")}</p>
    </section>
  );
}
export function Discovery({ map }: { map: boolean }) {
  const copy = useCopy();

  const [query] = useSearchParams();
  const target = places.find((p) => String(p.id) === query.get("place"));
  const event = !map
    ? events.find((e) => String(e.id) === query.get("event"))
    : undefined;
  const [city, setCity] = useState(
    event?.place.city ?? target?.city ?? (map ? cities[0] : "All"),
  );
  const [kind, setKind] = useState<string>(event?.type ?? "All");
  const [feature, setFeature] = useState("All");
  const [period, setPeriod] = useState("All dates");
  const [only, setOnly] = useState(!map && query.has("saved"));
  const [review, setReview] = useState<Place>();
  const [message, say] = useState("");
  const [{ data, error }, update] = useState(read);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (map) return;
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [map]);
  function show(p: Place) {
    const el = document.getElementById("place-" + p.id);
    el?.focus();
    el?.scrollIntoView({ block: "center" });
  }
  useEffect(() => {
    if (map && target) {
      const frame = requestAnimationFrame(() => show(target));
      return () => cancelAnimationFrame(frame);
    }
  }, [map, target]);
  function write(next: Data, text: string) {
    let failed = false;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      failed = true;
    }
    update({ data: next, error: failed });
    say(failed ? "Updated in memory only." : text);
  }
  function clear() {
    setCity(map ? cities[0] : "All");
    setKind("All");
    setFeature("All");
    setOnly(false);
    setPeriod("All dates");
    say("");
  }
  const match = (p: Place, type: string) =>
    (city === "All" || city === p.city) &&
    (kind === "All" || kind === type) &&
    (feature === "All" || p.access.includes(feature));
  const nearby = places
    .filter((p) => match(p, p.type))
    .sort((a, b) => a.distance - b.distance);
  const listings = events.filter(
    (e) =>
      match(e.place, e.type) &&
      (!only || data.saved.includes(e.id)) &&
      (period === "All dates" ||
        (period === "Upcoming" ? now < e.start : now >= e.start)),
  );
  const count = map ? nearby.length : listings.length;
  return (
    <div className="discover">
      <span className="badge">{copy("Local demo · Fictional listings")}</span>
      <div className="actions">
        <h1>{map ? copy("Accessibility Map") : copy("Events and Camps")}</h1>
        <Link className="secondary" to={map ? "/events" : "/map"}>
          {map ? <CalendarDays /> : <MapPin />}
          {map ? copy("Explore events") : copy("Explore places")}
        </Link>
      </div>
      <p>
        {map
          ? copy(
              "Compare sample access reports. Your reviews stay private and do not change the sample filters.",
            )
          : copy(
              "Browse free sample activities. Saving is a personal bookmark only. No registrations or equipment are offered.",
            )}
      </p>
      <div className="localBox">
        <div className="localGrid">
          <Select
            label="City"
            options={map ? cities : ["All", ...cities]}
            value={city}
            set={setCity}
          />
          <Select
            label={map ? "Place type" : "Event type"}
            options={[
              "All",
              ...new Set((map ? places : events).map((item) => item.type)),
            ]}
            value={kind}
            set={setKind}
          />
          <Select
            label="Venue access"
            options={["All", ...features]}
            value={feature}
            set={setFeature}
          />
          {!map && (
            <Select
              label="When"
              options={["All dates", "Upcoming", "Already started"]}
              value={period}
              set={setPeriod}
            />
          )}
        </div>
        <div className="actions">
          {!map && (
            <button
              className="secondary"
              aria-pressed={only}
              onClick={() => setOnly(!only)}
            >
              <Bookmark size={18} />
              {copy("Saved only (")}
              {data.saved.length})
            </button>
          )}
          <button className="secondary" onClick={clear}>
            {copy("Clear filters")}
          </button>
          <strong role="status">
            {count} {map ? copy("places") : copy("events")} {copy("found")}
          </strong>
        </div>
      </div>
      {error && (
        <p role="alert">
          {copy(
            "Browser storage unavailable or invalid. Changes may be lost when you leave.",
          )}
        </p>
      )}
      <div role="status">{message}</div>
      {!count ? (
        <p className="localBox">
          {copy("No matches. Clear filters to see all listings.")}
        </p>
      ) : map ? (
        <div className="localSplit">
          <Diagram matches={nearby} select={show} />
          <div>
            <h2>{copy("Places by distance")}</h2>
            {nearby.map((p) => {
              const row = data.reviews[p.id];
              return (
                <article
                  key={p.id}
                  className="localBox"
                  id={"place-" + p.id}
                  tabIndex={-1}
                  aria-label={p.name}
                >
                  <strong>
                    {p.type} · {p.distance.toFixed(2)} {copy("km")}
                  </strong>
                  <h3>
                    {(p.id % 6) + 1}. {p.name}
                  </h3>
                  <p>{p.access.join(" · ")}</p>
                  <p>
                    {copy("Sample community report ·")} {p.note}
                  </p>
                  {row && (
                    <>
                      <h4>{copy("Your private review")}</h4>
                      <ul>
                        {features.map((f, i) => (
                          <li key={f}>
                            {f} — {row[i]}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <div className="actions">
                    <button className="secondary" onClick={() => setReview(p)}>
                      {row ? copy("Edit review") : copy("Review access")}
                    </button>
                    {row && (
                      <button
                        className="secondary"
                        onClick={() => {
                          const reviews = { ...data.reviews };
                          delete reviews[p.id];
                          write({ ...data, reviews }, "Review removed.");
                        }}
                      >
                        {copy("Remove review")}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="eventGrid">
          {listings.map((e) => {
            const saved = data.saved.includes(e.id);
            return (
              <article key={e.id} className="localBox">
                <div className="actions">
                  <span className="dateBlock">
                    {e.date.slice(-2)} {copy("Jan 2027")}
                  </span>
                  <strong>{e.type}</strong>
                </div>
                <h2>{e.name}</h2>
                <p>
                  {e.time} IST · {e.place.city} {copy("· Free")}{" "}
                  {e.start <= now && copy("· Already started")}
                </p>
                <p>{e.detail}</p>
                <strong>
                  <CheckCircle2 size={17} aria-hidden="true" /> {e.support}
                </strong>
                <p>{e.place.access.join(" · ")}</p>
                <Link to={"/map?place=" + e.place.id}>
                  <MapPin size={18} />
                  {e.place.name}
                </Link>
                <button
                  className={saved ? "secondary" : "primary"}
                  onClick={() =>
                    write(
                      {
                        ...data,
                        saved: saved
                          ? data.saved.filter((id) => id !== e.id)
                          : [...data.saved, e.id],
                      },
                      saved
                        ? "Bookmark removed."
                        : "Event bookmarked on this device.",
                    )
                  }
                >
                  {saved ? copy("Remove bookmark") : copy("Save event")}
                </button>
              </article>
            );
          })}
        </div>
      )}
      {review && (
        <Review
          place={review}
          previous={data.reviews[review.id]}
          close={() => setReview(undefined)}
          save={(values) => {
            write(
              { ...data, reviews: { ...data.reviews, [review.id]: values } },
              "Private review saved.",
            );
            setReview(undefined);
          }}
        />
      )}
    </div>
  );
}

import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, MapPin, Bookmark } from "lucide-react";
import events from "./events.json";
import { resources } from "../resources/catalog";
import "./services.css";

const storageKey = "abiliti360.bookmarks.v1";
const allIds = new Set([...events, ...resources].map((row) => row.id));
function useBookmarks() {
  function readSaved(): string[] {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(raw))
        return [...new Set<string>(raw.filter((id) => allIds.has(id)))];
    } catch {}
    return [];
  }
  const [saved, set] = useState(readSaved);
  useEffect(() => {
    const sync = () => set(readSaved());
    window.addEventListener("storage", sync);
    window.addEventListener("bookmarks", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("bookmarks", sync);
    };
  }, []);

  const [message, say] = useState("");
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((s) => s !== id)
      : [...saved, id];
    set(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event("bookmarks"));
      say(
        next.includes(id)
          ? "Saved in this browser."
          : "Removed from this browser.",
      );
    } catch {
      say("Storage unavailable. This change lasts until you leave this page.");
    }
  }
  return { saved, toggle, message };
}
export function SaveGuide({ id, name }: { id: string; name: string }) {
  const { saved, toggle, message } = useBookmarks();
  return (
    <>
      <button aria-pressed={saved.includes(id)} onClick={() => toggle(id)}>
        <Bookmark size={17} />
        {saved.includes(id) ? "Remove bookmark" : "Bookmark guide"}
        <span className="sr-only"> {name}</span>
      </button>
      <small role="status">{message}</small>
    </>
  );
}
const cities = ["Kanpur", "Lucknow"];
const kinds = [...new Set(events.map((e) => e.kind))];
const features = [...new Set(events.flatMap((e) => e.access))];
export const when = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }) + " IST";
export function Explore({ id, title }: { id: string; title: string }) {
  const [query, change] = useSearchParams();
  const { saved, toggle, message } = useBookmarks();
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const map = id === "map",
    reminders = id === "notifications",
    browse = map || id === "events";
  const city = cities.find((c) => query.get("city") === c) ?? cities[0];
  const read = (key: string, values: string[]) =>
    values.find((v) => v === query.get(key)) ?? "";
  const feature = read("access", features),
    kind = read("kind", kinds);
  const focus = query.get("place");
  const rows = events
    .filter((e) =>
      browse
        ? e.city === city &&
          (!kind || kind === e.kind) &&
          (!feature || e.access.includes(feature))
        : saved.includes(e.id) && (!reminders || Date.parse(e.date) > now),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const books =
    id === "saved" ? resources.filter((r) => saved.includes(r.id)) : [];
  function select(label: string, key: string, values: string[], value: string) {
    return (
      <label>
        {label}
        <select
          value={value}
          onChange={(e) => {
            const q = new URLSearchParams(query);
            q.delete("place");
            q.set(key, e.target.value);
            change(q, { replace: true });
          }}
        >
          {key !== "city" && <option value="">All</option>}
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  function to(view: string, place = "") {
    const q = new URLSearchParams(query);
    if (place) q.set("place", place);
    return "/" + view + "?" + q.toString();
  }
  return (
    <div className="services">
      <span className="badge">
        {browse ? "Fictional venues · No GPS" : "This browser only"}
      </span>
      <h1>{title}</h1>
      <p>
        {reminders
          ? "Upcoming saved demo events in India time. Reminders appear here only."
          : browse
            ? "Compare sample venues before planning a visit. All locations and access details are fictional. No bookings are made."
            : "Bookmarks are visible to anyone using this browser. Remove them before leaving a shared device."}
      </p>
      <div className="actions">
        {["events", "map", "saved", "notifications"]
          .filter((k) => k !== id)
          .map((k) => (
            <Link
              key={k}
              className="secondary"
              to={browse && ["events", "map"].includes(k) ? to(k) : "/" + k}
            >
              {
                (
                  {
                    events: "Events",
                    map: "Map and list",
                    saved: "Saved resources",
                    notifications: "Reminders",
                  } as Record<string, string>
                )[k]
              }
            </Link>
          ))}
      </div>
      {browse && (
        <div className="finder">
          <div className="choices">
            {select("City", "city", cities, city)}
            {select("Event type", "kind", kinds, kind)}
            {select("Host-listed access", "access", features, feature)}
          </div>
          <button className="plain" onClick={() => change({})}>
            Reset filters
          </button>
        </div>
      )}
      <p role="status">
        {rows.length + books.length}{" "}
        {rows.length + books.length === 1 ? "result" : "results"}. {message}
      </p>
      {!rows.length && !books.length && (
        <p>
          {browse
            ? "No matches. Try a different city or clear the access filter. Unknown facilities are excluded when a feature is selected."
            : "Save an event to find it here."}
        </p>
      )}
      {map && rows.length > 0 && (
        <section aria-label="Illustrative venue map">
          <p>
            Sample diagram of {city} · No directions or scale. Select a number
            or use the equivalent list below.
          </p>
          <div className="diagram">
            {rows.map((e, i) => (
              <button
                key={e.id}
                aria-label={String(i + 1) + ". Show " + e.place}
                style={{ left: e.x + "%", top: e.y + "%" }}
                onClick={() => {
                  change(to("map", e.id).split("?")[1], { replace: true });
                  document.getElementById(e.id)?.focus();
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="guideGrid">
        {rows.map((e, i) => (
          <article
            key={e.id}
            id={e.id}
            tabIndex={-1}
            className={"guide " + (focus === e.id ? "chosen" : "")}
          >
            <span className="badge">{e.kind}</span>
            <h2>{map ? i + 1 + ". " + e.place : e.name}</h2>
            <p>
              <MapPin size={17} /> {map ? e.name : e.place} · {e.city}
            </p>
            <p>
              <CalendarDays size={17} />{" "}
              <time dateTime={e.date}>{when(e.date)}</time>{" "}
              {Date.parse(e.date) <= now ? "· Past" : ""}
            </p>
            <p>
              <strong>Host listing</strong> · {e.access.join(", ") || "Unknown"}
            </p>
            <p>
              <strong>Community · Unverified</strong> · {e.note}
            </p>
            <div className="actions">
              <button
                className="secondary"
                aria-label={
                  (saved.includes(e.id) ? "Remove " : "Save ") + e.name
                }
                onClick={() => toggle(e.id)}
              >
                <Bookmark size={17} />
                {saved.includes(e.id) ? "Remove" : "Save"}
              </button>
              {!map && (
                <Link
                  className="plain"
                  to={
                    browse
                      ? to("map", e.id)
                      : "/map?city=" + e.city + "&place=" + e.id
                  }
                >
                  View venue
                </Link>
              )}
            </div>
          </article>
        ))}
        {books.map((r) => (
          <article className="guide" key={r.id}>
            <h2>{r.title}</h2>
            <p>{r.benefit}</p>
            <a className="plain" href={r.sources[0][1]}>
              {r.sources[0][0]} ↗
            </a>
            <button className="secondary" onClick={() => toggle(r.id)}>
              Remove {r.title}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

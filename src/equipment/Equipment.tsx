import { useLang } from "../language";
import { equipmentSearch } from "./search";
import { Photo, EquipmentLinks } from "./Photo";
import { useCopy } from "../copy";
import { Link } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { MapPin, PackageCheck, Search, Truck } from "lucide-react";
import { Dialog } from "../Dialog";
import {
  catalog,
  dateAfter,
  readTickets,
  saveTickets,
  shapes,
  stages,
  type Ticket,
  type Listing,
} from "./catalog";
import "./market.css";

const defaults = {
  query: "",
  city: "Kanpur",
  price: "All prices",
  method: "Any handover",
  radius: "Any distance",
  date: dateAfter(0),
  available: false,
};
const money = (amount: number) =>
  amount ? "₹" + amount.toLocaleString("en-IN") : "Free";
export function Art({ item }: { item: { shape: string; photo?: string } }) {
  return (
    <Photo shape={item.shape} photo={item.photo}>
      <div className={"art " + item.shape}>
        <svg aria-hidden="true" viewBox="0 0 160 136">
          <ellipse
            cx="80"
            cy="111"
            rx="57"
            ry="6"
            fill="currentColor"
            opacity=".13"
          />
          <path
            d={shapes[item.shape as keyof typeof shapes] || shapes.chair}
            stroke="currentColor"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </Photo>
  );
}
function Request({
  guided,
  item,
  start,
  deliver,
  save,
}: {
  guided: boolean;
  item: Listing;
  start: string;
  deliver: boolean;
  save: (t: Ticket) => void;
}) {
  const copy = useCopy();

  const [date, setDate] = useState(start),
    [days, setDays] = useState("1"),
    [delivery, setDelivery] = useState(deliver);
  const min = dateAfter(item.wait);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({
          id: item.id,
          start: date,
          days: Number(days),
          delivery,
          step: 0,
        });
      }}
    >
      <p>
        {item.owner} · {item.kind} {copy("· Unverified")}
      </p>
      <p>
        {item.area}, {item.city} · {item.condition}
      </p>
      <p>
        {copy(
          "Demo only. Confirm condition, suitability and availability with a qualified provider before use.",
        )}
      </p>
      <label>
        {copy("Start date")}
        <input
          type="date"
          required
          min={min}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <label>
        {copy("Duration in days (1–30)")}
        <input
          type="number"
          required
          min="1"
          max="30"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />
      </label>
      <label>
        {copy("Handover")}
        <select
          value={delivery ? "Delivery" : "Pickup"}
          onChange={(e) => setDelivery(e.target.value === "Delivery")}
        >
          <option>Pickup</option>
          {!guided && item.delivery && <option>Delivery</option>}
        </select>
      </label>
      <p role="status">
        {Number.isInteger(+days) && +days > 0 && +days <= 30 ? (
          <strong>
            {copy("Equipment total ·")} {money(item.rate * Number(days))}
          </strong>
        ) : (
          "Choose 1 to 30 whole days."
        )}
      </p>
      <p>
        {delivery ? copy("Delivery costs excluded. ") : ""}
        {guided ? "Practice only. Leaving this page clears this demo. No payment or contact." : copy("Saved on this device only. No payment or message will be sent.")}
      </p>
      <button className="primary">{copy("Save demo request")}</button>
    </form>
  );
}
export function Equipment({embedded = false}: {embedded?: boolean}) {
  const { t: translate } = useLang();
  const params = new URLSearchParams(location.search);
  const linked = catalog.find(v => v.id === params.get("item"));
  const guided = !embedded && linked?.id === "K1" && params.get("demo") === "1";
  const Heading = embedded ? "h2" : "h1";
  const status = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const pendingFocus = useRef<number | null>(null);
  const copy = useCopy();

  const [f, update] = useState(() => {
      const id = new URLSearchParams(location.search).get("item");
      const x = catalog.find((v) => v.id === id);
      return x ? { ...defaults, city: x.city, query: x.name } : defaults;
    }),
    [selected, select] = useState<Listing>(),
    [tracking, track] = useState(false);
  const [tickets, set] = useState<Ticket[]>(),
    [warning, warn] = useState(false),
    [message, say] = useState("");
  useEffect(() => {
    if (guided) { set([]); return; }
    try {
      set(readTickets());
    } catch {
      warn(true);
      set([]);
    }
  }, []);
  const readyToFocus = !!tickets;
  useEffect(() => {
    if (!readyToFocus || !linked) return;
    const frame = requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({block:"center"});
    });
    return () => cancelAnimationFrame(frame);
  }, [readyToFocus,linked]);
  useEffect(() => {
    const n = pendingFocus.current;
    if (n === null) return;
    pendingFocus.current = null;
    const target = document.getElementById("demo-step-" + n) ?? status.current;
    target?.focus();
    target?.scrollIntoView({ block: "nearest" });
  }, [tickets,tracking]);
  if (!tickets) return <p role="status">{copy("Loading demo requests…")}</p>;
  function commit(next: Ticket[], text: string, index = -1) {
    pendingFocus.current = index;
    set(next);
    say(text);
    if (!guided && !warning)
      try {
        saveTickets(next);
      } catch {
        warn(true);
      }
  }
  function filter(key: keyof typeof f, options: string[], label: string) {
    return (
      <label>
        {copy(label)}
        <select
          value={String(f[key])}
          onChange={(e) => update({ ...f, [key]: e.target.value })}
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {copy(o)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const matchesQuery = equipmentSearch(f.query);
  const matches = catalog.filter(
    (x) =>
      x.city === f.city &&
      matchesQuery(x.shape, x.name, x.area, x.city, x.owner, x.kind) &&
      (f.price === "All prices" ||
        (f.price === "Free loan") === (x.rate === 0)) &&
      (f.method !== "Delivery" || x.delivery) &&
      !(parseInt(f.radius) < x.km) &&
      (!f.available || dateAfter(x.wait) <= f.date),
  );
  const active = (id: string) => tickets.some((t) => t.id === id && t.step < 3);
  return (
    <section className="market">
      <div className="marketIntro">
      <div className="row">
        <span className="badge">{copy("Demo marketplace")}</span>
        {!guided && <button
          className="secondary"
          onClick={() => {
            pendingFocus.current = -1;
            track(!tracking);
            say("");
          }}
        >
          <PackageCheck size={19} />
          {tracking
            ? copy("Browse equipment")
            : copy("My requests") + " (" + tickets.length + ")"}
        </button>}
      </div>
      <Heading>{guided ? translate("Practise borrowing", "उधार लेने का अभ्यास") : copy("Assistive Equipment")}</Heading>
      {!guided && <EquipmentLinks />}
      {guided && <p>{translate("Fictional wheelchair. Choose dates, then simulate acceptance, pickup and return. No booking or contact.", "काल्पनिक व्हीलचेयर। तारीखें चुनकर मंज़ूरी, पिकअप और वापसी का अभ्यास करें। असली बुकिंग या संपर्क नहीं होगा।")}</p>}
      {params.has("item") && !linked && <p role="alert">Example not found. Browse fictional examples below.</p>}
      {linked && <Link to="/equipment">{translate("Exit example","उदाहरण बंद करें")}</Link>}
      <p>
        {copy(
          "Borrow or rent near you. Providers, distances and availability are fictional.",
        )}
      </p>
      </div>
      {warning && (
        <p role="alert">
          {copy(
            "Browser storage unavailable or unreadable. Changes last only while this page stays open.",
          )}
        </p>
      )}
      <div role="status" className="demo-focus" ref={status} tabIndex={-1} aria-atomic="true">{message || (tracking ? copy("My requests") + " · " + tickets.length : "")}</div>
      {tracking ? (
        <section className="panel">
          <h2>{copy("My requests")}</h2>
          <p>{copy("Simulate each step locally. No provider is contacted.")}</p>
          {!tickets.length && (
            <p>
              {copy("No requests yet. Choose Browse equipment to get started.")}
            </p>
          )}
          {tickets.map((t, i) => {
            const x = catalog.find((x) => x.id === t.id)!;
            const stage =
              t.delivery && t.step === 2 ? "Delivered" : stages[t.step];
            return (
              <article className="ticket" key={x.id + i}>
                <div className="row">
                  <h3 className="demo-focus" tabIndex={-1} id={"demo-step-" + i} aria-describedby={"demo-state-" + i}>{x.name} · {stage === "Returned" ? translate("Demo complete","डेमो पूरा हुआ") : translate("Demo request","डेमो अनुरोध")}</h3>
                  <strong id={"demo-state-" + i} className="badge">{stage}</strong>
                </div>
                <p>
                  {x.owner} · {x.area}, {x.city}
                </p>
                <p>
                  {t.start} · {t.days}{" "}
                  {t.days === 1 ? copy("day") : copy("days")} ·{" "}
                  {t.delivery ? copy("Delivery") : copy("Pickup")} ·{" "}
                  {money(x.rate * t.days)}
                </p>
                <div className="row">
                  {t.step === 3 && x.id === "K1" && <Link className="primary" to="/schemes?adip">{translate("Explore ADIP support · Check eligibility", "ADIP योजना देखें · पात्रता जाँचें")}</Link>}
                  {t.step < 3 && (
                    <button
                      className="primary"
                      onClick={() =>
                        commit(
                          tickets.map((v, j) =>
                            i === j ? { ...v, step: v.step + 1 } : v,
                          ),
                          x.name + " · " + (t.delivery && t.step === 1 ? "Delivered" : stages[t.step + 1]),
                          i,
                        )
                      }
                    >
                      {copy("Simulate")}{" "}
                      {t.step === 0
                        ? copy("acceptance")
                        : t.step === 1
                          ? t.delivery
                            ? copy("delivery")
                            : copy("pickup")
                          : copy("return")}
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={() =>
                      commit(
                        tickets.filter((_, j) => j !== i),
                        x.name + " removed.",
                      )
                    }
                  >
                    {t.step === 3
                      ? copy("Delete record")
                      : copy("Cancel request")}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <>
          {!guided && <section aria-label={copy("Equipment filters")} className="filters">
            <label className="search">
              <span>
                <Search size={17} />
                {copy("Search equipment or area")}
              </span>
              <input
                type="search"
                placeholder="Wheelchair, cane, Kakadeo…"
                value={f.query}
                onChange={(e) => update({ ...f, query: e.target.value })}
              />
            </label>
            {filter("city", ["Kanpur", "Lucknow"], "City")}
            {filter("price", ["All prices", "Free loan", "Rental"], "Price")}
            {filter(
              "method",
              ["Any handover", "Pickup", "Delivery"],
              "Handover",
            )}
            {filter(
              "radius",
              ["Any distance", "2 km", "5 km", "10 km"],
              "From centre",
            )}
            <label>
              {copy("Needed from")}
              <input
                type="date"
                min={dateAfter(0)}
                value={f.date}
                onChange={(e) => update({ ...f, date: e.target.value })}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={f.available}
                onChange={(e) => update({ ...f, available: e.target.checked })}
              />
              {copy("Available only")}
            </label>
            <button
              className="reset"
              onClick={() => update({ ...defaults, date: dateAfter(0) })}
            >
              {copy("Reset filters")}
            </button>
          </section>}
          {!f.date || f.date < dateAfter(0) ? (
            <p role="alert">{copy("Choose today or a future date.")}</p>
          ) : (
            <>
              <div className="row">
                <h2 aria-live="polite">
                  {matches.length}{" "}
                  {matches.length === 1 ? copy("result") : copy("results")}{" "}
                  {copy("in")} {f.city}
                </h2>
                <p>{copy("Sample distances from city centre")}</p>
              </div>
              {!matches.length && (
                <div className="panel">
                  <h3>{copy("No equipment matches these filters")}</h3>
                  <p>
                    {copy("Try a different area or increase the distance.")}
                  </p>
                  <Link
                    className="primary"
                    to="/assistance"
                    state={{ equipment: true, city: f.city }}
                  >
                    {copy("Ask the community")}
                  </Link>
                  <button
                    className="secondary"
                    onClick={() => update(defaults)}
                  >
                    {copy("Show all in Kanpur")}
                  </button>
                </div>
              )}
              <div className="inventory">
                {(guided ? matches.filter(x => x.id === "K1") : matches).map((x) => {
                  const ready = f.date >= dateAfter(x.wait);
                  return (
                    <article key={x.id}>
                      <Art item={x} />
                      <div className="summary">
                        <strong>
                          {money(x.rate)}
                          {x.rate ? copy(" / day") : copy(" loan")}
                        </strong>
                        <h3 ref={linked?.id === x.id ? heading : undefined} tabIndex={-1} className="demo-focus">{linked?.id === x.id && translate("Fictional example · ","काल्पनिक उदाहरण · ")}{x.name}</h3>
                        <p>
                          <MapPin size={16} />
                          {x.area} · {x.km} {copy("km")}
                        </p>
                        <p>
                          <Truck size={16} />
                          {x.delivery
                            ? copy("Pickup or delivery")
                            : copy("Pickup only")}
                        </p>
                        <p>
                          {x.owner} · {x.kind}
                        </p>
                        <p>
                          {x.condition} ·{" "}
                          {ready
                            ? copy("Available")
                            : "From " + dateAfter(x.wait)}
                        </p>
                        <button
                          className="primary"
                          aria-label={
                            (active(x.id)
                              ? "Track request"
                              : ready
                                ? "View & request"
                                : "Choose later date") +
                            " · " +
                            x.name
                          }
                          onClick={() => {
                            say("");
                            if (active(x.id)) {
                              pendingFocus.current = tickets.findIndex(ticket => ticket.id === x.id && ticket.step < 3);
                              track(true);
                            }
                            else select(x);
                          }}
                        >
                          {active(x.id)
                            ? copy("Track request")
                            : ready
                              ? copy("View & request")
                              : copy("Choose later date")}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
      {selected && (
        <Dialog title={selected.name} close={() => select(undefined)}>
          <Request guided={guided}
            item={selected}
            start={
              f.date < dateAfter(selected.wait)
                ? dateAfter(selected.wait)
                : f.date
            }
            deliver={f.method === "Delivery"}
            save={(t) => {
              commit([t, ...tickets], "Demo request added. Pending.", 0);
              select(undefined);
              track(true);

            }}
          />
        </Dialog>
      )}
    </section>
  );
}


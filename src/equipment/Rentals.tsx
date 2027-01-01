import { catalog } from "./catalog";
import { RentalCalendar } from "./RentalCalendar";
import { VoiceSearch } from "./VoiceSearch";
import { areaKey, centres, RentalMap } from "./RentalMap";
import { ownerInventory } from "./inventory";
import { supportSignIn } from "../auth/continueTo";
import { equipmentSearch } from "./search";
import { useLang } from "../language";
import { PhotoInput } from "./Photo";
import { useCopy } from "../copy";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Plus,
  MapPin,
  RefreshCw,
  PackageOpen,
  CalendarDays,
  ArrowRight,
} from "lucide-react";
import { useMemberProfile } from "../account/useMemberProfile";
import { Equipment, Art } from "./Equipment";
import {
  type Item,
  type Booking,
  type Dates,
  connected,
  listings,
  api,
  prepareTrackingStop,
  update,
  RentalError,
  categories,
  amount,
  today,
  days,
  formatDate,
} from "./rentals";
import "./rentals.css";

const personal = (shape: string) => ["neck","lumbar","back","hearing","knee","wrist"].includes(shape);
const ortho = ["chair","power","walker","cane","crutch","scooter","rollator","bed","commode","transfer","neck","lumbar","back","knee","wrist"];
type View = "Browse" | "My listings" | "My requests" | "Review queue";
type Editor =
  | { action: "create" }
  | { action: "request"; item: Item; date: string; until: string }
  | { action: "approve"; item: Item; booking: Booking };
const range = ({ start, end }: Dates) =>
  formatDate(start) + (end !== start ? " – " + formatDate(end) : "");
const open = (b: Booking) =>
  ["Pending", "Approved", "Collected", "Return requested"].includes(b.state);
const messages: Record<string, string> = {
  reconfirm: "Availability confirmed.",
  create: "Listing submitted for moderator review.",
  request: "Request sent. The owner can now review your dates.",
  publish: "Listing published.",
  reject: "Listing rejected.",
  approve: "Booking approved. The borrower can now see the pickup details.",
  decline: "Request declined.",
  collect: "Collection recorded.",
  dispatch: "Delivery dispatch recorded.",
  delivered: "Delivery receipt confirmed.",
  recover: "Physical return recorded. Delivery tracking has ended.",
  return: "Return requested. The owner will confirm receipt.",
  confirm: "Return confirmed. Check the listing before lending again.",
  cancel: "Booking cancelled.",
  pause: "Listing paused. Existing bookings are still visible.",
  resume: "Listing is available again.",
};

function ListingForm({
  editor,
  busy,
  save,
  cancel,
}: {
  editor: Editor;
  busy: boolean;
  save: (data: object) => void;
  cancel: () => void;
}) {
  const copy = useCopy();
  const { t } = useLang();

  const item = editor.action === "create" ? null : editor.item;
  const [mode, setMode] = useState<"rent" | "sale">("rent");
  const sale = item?.mode === "sale";
  const min = item && item.start > today() ? item.start : today();
  const initial =
    editor.action === "request" && editor.date ? editor.date : min;
  const [start, setStart] = useState(initial),
    [end, setEnd] = useState(editor.action === "request" && editor.until ? editor.until : initial);
  const [shape, chooseShape] = useState("chair");
  const [condition, chooseCondition] = useState("Good");
  const length = days({ start, end });
  const conflict = item?.reserved.some((d) => sale || personal(item.shape) || (start <= d.end && end >= d.start));
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (editor.action === "create")
      save({
        ...fields,
        ownerConfirmed: fields.ownerConfirmed === "on",
        rate: Number(fields.rate),
      });
    else if (editor.action === "approve")
      save({
        id: editor.item.id,
        booking: editor.booking.id,
        pickup: fields.pickup,
        handoff: fields.handoff,
        courier: fields.courier,
      });
    else save({ id: editor.item.id, start, end: sale ? start : end, preference: fields.preference });
  }
  return (
    <form className="rental-form panel" onSubmit={submit}>
      <h2 id="rental-form-title">
        {editor.action === "create"
          ? copy("List equipment")
          : editor.action === "approve"
            ? copy("Approve pickup")
            : sale ? "Request to buy" : copy("Request equipment")}
      </h2>
      {item && (
        <p>
          {item.title} · {item.area}, {item.city} ·{" "}
          {item.rate ? amount(item.rate) + (sale ? " total" : " per day") : copy("Free")}
        </p>
      )}
      <fieldset disabled={busy}>
        {editor.action === "create" && (
          <>
            <p>
              {copy(
                "List one item at a time. Use a neighbourhood, never a home address. Leave out phone numbers, links and personal details.",
              )}
            </p>
            <label>
              {copy("Listing title")}
              <input
                name="title"
                placeholder="Folding wheelchair"
                maxLength={80}
                required
              />
            </label>
            <label>Listing type
              <select name="mode" value={mode} onChange={e => setMode(e.target.value as "rent" | "sale")}>
                <option value="rent">Rent / free lending</option>
                <option value="sale">Resale / give away permanently</option>
              </select>
            </label>
            <PhotoInput />
            <p>
              {t("List only your own or your organization’s equipment. Shops should use Shop Marketplace. Personal braces and hearing aids must be new and are limited to one recipient. Never share single-patient or custom-fitted items.", "केवल अपने या संस्था के उपकरण जोड़ें। दुकानें अलग बाज़ार में जाएँ। निजी ब्रेस और सुनने के उपकरण नए और एक ही व्यक्ति के लिए हों। कस्टम या एक मरीज के उपकरण साझा न करें।")}
            </p>
            <div className="rent-pair">
              <label>
                {copy("Category")}
                <select name="shape" value={shape} onChange={e => chooseShape(e.target.value)}>
                  {Object.entries(categories).map(([key, text]) => (
                    <option value={key} key={key}>
                      {text}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {copy("Condition")}
                <select name="condition" required value={personal(shape) && condition !== "New" ? "" : condition}
                  onChange={e => chooseCondition(e.target.value)}>
                  {personal(shape) && <option disabled value="">{t("Confirm new condition", "नए होने की पुष्टि करें")}</option>}
                  {(personal(shape) ? ["New"] : ["Good", "Like new", "New", "Used"]).map((text) => (
                    <option key={text}>{text}</option>
                  ))}
                </select>
              </label>
              <label>
                {copy("City")}
                <input
                  required
                  maxLength={60}
                  name="city"
                  placeholder="Kanpur"
                />
              </label>
              <label>
                {copy("Neighbourhood")}
                <input
                  required
                  name="area"
                  maxLength={60}
                  placeholder="Civil Lines"
                />
              </label>
            </div>
            <label>
              {mode === "sale" ? "Total resale price in ₹ (0 for giveaway)" : copy("Daily price in ₹ (0 for free)")}
              <input
                type="number"
                name="rate"
                required
                min={0}
                max={mode === "sale" ? 100000 : 10000}
                defaultValue={0}
              />
            </label>
          </>
        )}
        {editor.action === "approve" ? (
          <>
            <p>
              {range(editor.booking)} {copy("· Total")}{" "}
              {amount(editor.item.rate * (sale ? 1 : days(editor.booking)))}
            </p>
            <label>
              Handoff method
              <select name="handoff" defaultValue={editor.booking.preference || "pickup"}>
                <option value="pickup">Pickup</option>
                <option value="delivery">Owner-arranged delivery</option>
              </select>
            </label>
            <label>Delivery provider (only when delivery is selected)
              <select name="courier">
                <option value="owner">Owner delivers personally</option>
                <option value="porter">Porter (book separately)</option>
                <option value="uber">Uber Parcel (book separately)</option>
                <option value="other">Other courier (book separately)</option>
              </select>
            </label>
            <CourierOptions />
            <p>
              Agree on a public handoff point. No courier or payment is booked
              by Abiliti360.
            </p>
            <label>
              {copy("Public pickup point and time")}
              <input
                required
                maxLength={160}
                name="pickup"
                placeholder="Main library entrance, 10 am IST"
              />
            </label>
            <p>
              {copy(
                "Only the approved borrower sees this. Use a public place and agree on the handover; for rentals, agree on a return time. Conflicting pending requests will be declined.",
              )}
            </p>
          </>
        ) : (
          <>
            <div className="rent-pair">
              <label>
                {sale ? "Handover date" : item ? copy("Start date") : copy("Available from")}
                <input
                  name="start"
                  type="date"
                  min={min}
                  max={item?.end}
                  value={start}
                  required
                  onChange={(e) => {
                    setStart(e.target.value);
                    if (sale || end < e.target.value) setEnd(e.target.value);
                  }}
                />
              </label>
              {!sale && <label>
                {item ? copy("End date") : copy("Available until")}
                <input
                  name="end"
                  type="date"
                  min={start || min}
                  max={item?.end}
                  value={end}
                  required
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>}
            </div>
            {item ? (
              <>
                <p>
                  {sale ? "Choose a handover day within" : copy("Choose up to 30 days within")} {range(item)}. Confirm handover with the owner.
                </p>
                {!sale && !personal(item.shape) && (
                  <RentalCalendar item={item} min={min} start={start} end={end}
                    choose={dates => { setStart(dates.start); setEnd(dates.end); }} />
                )}
                <label>Preferred handover
                  <select name="preference"><option value="pickup">Pickup</option><option value="delivery">Request delivery (owner confirms)</option></select>
                </label>
                {conflict ? (
                  <p role="alert">
                    {copy(
                      "Already booked on these dates. Choose another range.",
                    )}
                  </p>
                ) : length > 30 ? (
                  <p role="alert">{copy("Choose 30 days or fewer.")}</p>
                ) : (
                  length > 0 && (
                    <strong role="status" aria-atomic="true">
                      {length} {length === 1 ? copy("day") : copy("days")}{" "}
                      {copy("· Total")} {amount((sale ? 1 : length) * item.rate)}
                    </strong>
                  )
                )}
                {item.reserved.length > 0 && (
                  <p>
                    {copy("Booked dates ·")}{" "}
                    {item.reserved.map(range).join(", ")}
                  </p>
                )}
              </>
            ) : (
              <p>
                {copy(
                  "Use dates within the next year. A moderator reviews your listing before it appears.",
                )}
              </p>
            )}
          </>
        )}
        {editor.action === "create" && (
          <label className="check stockCheck">
            <input type="checkbox" name="ownerConfirmed" required />
            {t(
              "I have this real item and permission to offer it on these dates. The condition and price are accurate.",
              "यह वास्तविक उपकरण मेरे पास है और इन तारीखों पर इसे देने की अनुमति है। स्थिति और रोज़ का किराया सही हैं।",
            )}
          </label>
        )}
        <div className="actions">
          <button
            className="primary"
            disabled={editor.action === "request" && (conflict || length > 30)}
          >
            {editor.action === "create"
              ? copy("Submit listing")
              : editor.action === "approve"
                ? copy("Confirm approval")
                : copy("Send request")}
          </button>
          <button className="secondary" type="button" onClick={cancel}>
            {copy("Cancel")}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

type DeliveryPoint = {
  latE3: number;
  lonE3: number;
  updated: number;
  expires: number;
};
function DeliveryLocation({ item, booking }: { item: Item; booking: Booking }) {
  const [consent, setConsent] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [watching, setWatching] = useState(false);
  const [point, setPoint] = useState<DeliveryPoint | null>(null);
  const [message, setMessage] = useState("");
  const session = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<Promise<unknown>>(Promise.resolve());
  const stopSender = useRef<((body: object) => Promise<void>) | null>(null);
  const alive = useRef(true);
  const ids = { id: item.id, booking: booking.id };
  // The server checks the owner and recipient against this dispatched booking.
  async function stop(announce = true) {
    const token = session.current;
    session.current = null;
    window.clearTimeout(timer.current);
    if (alive.current) {
      setSharing(false);
      setConsent(false);
      setPoint(null);
    }
    if (!token) return;
    if (alive.current) setStopping(true);
    const send = stopSender.current;
    stopSender.current = null;
    const body = { ...ids, action: "trackingStop", session: token };
    // Queue a keepalive stop synchronously, before waiting on an in-flight point.
    // Retry after the pending request if the page is still running.
    const immediate = send ? send(body).catch(() => {}) : Promise.resolve();
    try {
      await Promise.all([pending.current.catch(() => {}), immediate]);
      if (send) await send(body);
      else await api(body);
      if (alive.current && announce) setMessage("Location sharing stopped.");
    } catch {
      if (alive.current && announce)
        setMessage(
          "Stopped on this device. The last shared point expires within two minutes.",
        );
    } finally {
      if (alive.current) setStopping(false);
    }
  }
  function start() {
    if (!consent || stopping || session.current || document.hidden) return;
    if (!navigator.geolocation) {
      setMessage("Location is unavailable on this device.");
      return;
    }
    const token = crypto.randomUUID();
    session.current = token;
    setSharing(true);
    setMessage("Requesting location permission…");
    async function send(first: boolean) {
      if (session.current !== token || document.hidden) return;
      try {
        const location = await new Promise<GeolocationPosition>(
          (resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: false,
              timeout: 10000,
              maximumAge: 0,
            }),
        );
        if (session.current !== token || document.hidden) return;
        if (location.coords.accuracy > 3000)
          throw Error("Location is too imprecise.");
        const request = api<{ point: DeliveryPoint }>({
          ...ids,
          action: first ? "trackingStart" : "trackingUpdate",
          session: token,
          consent: true,
          latE3: Math.round(location.coords.latitude * 1000),
          lonE3: Math.round(location.coords.longitude * 1000),
        });
        pending.current = request;
        const result = await request;
        if (!alive.current || session.current !== token) return;
        setPoint(result.point);
        setMessage(
          "Sharing approximate location while this page remains open.",
        );
        timer.current = window.setTimeout(() => void send(false), 30000);
      } catch {
        if (session.current !== token) return;
        await stop(false);
        if (alive.current)
          setMessage(
            "Location update failed or permission was denied. Sharing is stopped; any previous point expires within two minutes.",
          );
      }
    }
    void prepareTrackingStop().then(sender => {
      if (session.current !== token || document.hidden) return;
      stopSender.current = sender;
      void send(true);
    }).catch(() => {
      if (session.current !== token) return;
      session.current = null;
      setSharing(false);
      setConsent(false);
      setMessage("Could not prepare secure location sharing. Sign in again.");
    });
  }
  useEffect(() => {
    alive.current = true;
    const pause = () => {
      if (session.current) void stop();
      setWatching(false);
      setPoint(null);
      if (!item.mine) setMessage("");
    };
    const hidden = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", pause);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", pause);
      void stop(false);
    };
  }, [item.id, booking.id]);
  useEffect(() => {
    if (!watching || item.mine) return;
    let current = true;
    let task: number | undefined;
    async function read() {
      if (!current) return;
      if (!document.hidden) {
        try {
          const result = await api<{ point: DeliveryPoint | null }>({
            ...ids,
            action: "trackingRead",
          });
          if (!current || document.hidden) return;
          setPoint(result.point);
          setMessage(
            result.point
              ? "Latest owner-shared point."
              : "No recent location shared by the owner.",
          );
        } catch {
          if (!current || document.hidden) return;
          setPoint(null);
          setMessage("Location could not be updated. Try again later.");
        }
      }
      if (current) task = window.setTimeout(read, 30000);
    }
    void read();
    return () => {
      current = false;
      window.clearTimeout(task);
    };
  }, [watching, item.mine, item.id, booking.id]);
  useEffect(() => {
    if (!point) return;
    const timeout = window.setTimeout(
      () => setPoint(null),
      Math.max(0, point.expires * 1000 - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [point]);
  return (
    <div className="rental-ticket" aria-label="Optional owner location">
      <h4>Owner-shared location</h4>
      <p>
        Approximate location only, not a courier or arrival estimate. Only the
        owner and recipient of this dispatched booking can access the latest
        point. It expires from view after two minutes. Leaving this tab stops
        sharing or checking on this device. The stop request is best effort; the last server point expires within two minutes. Choose the relevant control again to resume.
      </p>
      {item.mine ? (
        <>
          {!sharing && (
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />{" "}
              I am delivering this item and consent to sharing my approximate
              location with the recipient. Do not share from home or while off
              duty.
            </label>
          )}
          <button
            type="button"
            disabled={stopping || (!sharing && !consent)}
            onClick={() => (sharing ? void stop() : start())}
          >
            {stopping ? "Stopping location sharing…" : sharing ? "Stop location sharing" : "Share delivery location"}
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => {
            if (document.hidden) return;
            setWatching(!watching);
            setPoint(null);
            setMessage("");
          }}
        >
          {watching ? "Stop checking location" : "Check owner location"}
        </button>
      )}
      <p role="status">{message}</p>
      {point && point.expires * 1000 > Date.now() && (
        <p>
          Approximate coordinates: {point.latE3 / 1000}, {point.lonE3 / 1000}.
          Updated {new Date(point.updated * 1000).toLocaleTimeString()}.{" "}
          <a
            href={`https://www.openstreetmap.org/?mlat=${point.latE3 / 1000}&mlon=${point.lonE3 / 1000}#map=16/${point.latE3 / 1000}/${point.lonE3 / 1000}`}
            target="_blank"
            rel="noreferrer"
          >
            Open in OpenStreetMap (shares this point with the map provider)
          </a>
        </p>
      )}
    </div>
  );
}

function CourierOptions() {
  return <div className="courier-options">
    <p>Check coverage, package limits, equipment suitability and the complete fee directly with the provider. No automatic booking or live courier GPS is connected. Never send a person's location without consent.</p>
    <div className="actions"><a href="https://porter.in/" target="_blank" rel="noreferrer">Open Porter</a><a href="https://www.uber.com/in/en/item-delivery/" target="_blank" rel="noreferrer">Open Uber Parcel</a></div>
  </div>;
}

function Marketplace({ staff }: { staff: boolean }) {
  const copy = useCopy();
  const { t } = useLang();

  const [params, changeParams] = useSearchParams();
  const { hash } = useLocation();
  const [simple, setSimple] = useState(false);
  const donated = params.get("source") === "second-life";
  function showDonated(on: boolean) {
    const next = new URLSearchParams(params);
    if (on) next.set("source", "second-life");
    else next.delete("source");
    changeParams(next, { replace: true, preventScrollReset: true });
  }
  const [items, setItems] = useState<Item[]>([]),
    [partners, setPartners] = useState(false),
    [editor, setEditor] = useState<Editor | null>(null);
  const [eligible, setEligible] = useState<boolean | null>(null);
  const [locationMessage, setLocationMessage] = useState("");
  const [locating, setLocating] = useState(false);
  function nearby() {
    if (!navigator.geolocation)
      return setLocationMessage(
        "Location is not available. Search by city instead.",
      );
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Approximate supported city centres; no coordinates are transmitted or saved.
        const closest = centres
          .map(([city, lat, lon]) => ({
            city,
            distance: Math.hypot(
              (coords.latitude - lat) * 111,
              (coords.longitude - lon) * 111 * Math.cos((lat * Math.PI) / 180),
            ),
          }))
          .sort((a, b) => a.distance - b.distance)[0];
        if (closest.distance < 40 && coords.accuracy < 40000) {
          selectArea("");
          setQuery(closest.city);
          setLocationMessage(
            "Showing equipment near " + closest.city + " (city-level filter).",
          );
        } else
          setLocationMessage(
            "No supported city detected. Search for your city manually.",
          );
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationMessage(
          "Location not available or permission denied. Search by city instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }
  const [listingMode, setListingMode] = useState("rent");
  const [area, selectArea] = useState("");
  const [duration, setDuration] = useState(1);
  const [recovery, setRecovery] = useState(false);
  const [budget, setBudget] = useState("");
  const [query, setQuery] = useState(""),
    [order, sortBy] = useState("default"),
    [category, setCategory] = useState(""),
    [free, setFree] = useState(false),
    [date, setDate] = useState("");
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const result = useRef<HTMLDivElement>(null);
  const editorTop = useRef<HTMLDivElement>(null);
  const previousEditor = useRef<Editor | null>(null);
  useEffect(() => {
    const closed = previousEditor.current;
    previousEditor.current = editor;
    if (editor) editorTop.current?.focus();
    else if (closed) {
      const trigger = closed.action === "create" ? "rent-create"
        : closed.action === "approve" ? "rent-approve-" + closed.booking.id
        : "rent-request-" + closed.item.id;
      const target = notice ? result.current : document.getElementById(trigger);
      (target ?? result.current)?.focus();
    }
  }, [editor, notice]);
  useEffect(() => {
    if (notice || error) result.current?.scrollIntoView({ block: "nearest" });
  }, [notice, error]);
  async function refresh() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const [items, check] = await Promise.all([
        listings(),
        api<{ eligible: boolean }>({ action: "eligibility" }).catch(() => null),
      ]);
      setItems(items);
      setEligible(check?.eligible ?? null);
    } catch {
      setError("Could not load equipment. Try Refresh or sign in again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  function edit(value: Editor | null) {
    setEditor(value);
    setNotice("");
    setError("");
  }
  async function act(action: string, data: object) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const item = await update({ ...data, action });
      setItems((old) => [item, ...old.filter((row) => row.id !== item.id)]);
      if (action === "create") setView("My listings");
      if (action === "request") setView("My requests");
      setEditor(null);
      setNotice(messages[action]);
    } catch (e) {
      setError(
        e instanceof RentalError
          ? e.message
          : "Could not confirm the change. Refresh and check before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  const views: View[] = ["Browse", "My requests", "My listings"];
  if (staff) views.push("Review queue");
  const tab = params.get("view");
  const view: View = tab === "mine" ? "My listings" : tab === "requests" ? "My requests" :
    tab === "review" && staff ? "Review queue" : "Browse";
  function setView(value: View) {
    const next = new URLSearchParams(params);
    if (value === "Browse") next.delete("view");
    else next.set("view", value === "My listings" ? "mine" : value === "My requests" ? "requests" : "review");
    changeParams(next, { replace: true, preventScrollReset: true });
  }
  const jumped = useRef("");
  useEffect(() => {
    if (!hash) { jumped.current = ""; return; }
    if (busy || editor || error || jumped.current === hash || !/^#rent-(booking|listing)-[a-zA-Z0-9-]+$/.test(hash)) return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      jumped.current = hash;
      target.focus();
    }
  }, [hash, busy, editor, error, items, view]);
  const matchesQuery = equipmentSearch(query);
  const day = today();
  useEffect(() => {
    setNotice("");
  }, [query, category, date, area, duration, budget, order, recovery, donated, partners, free, listingMode]);
  const stock = view === "My listings" && !busy && !error ? ownerInventory(items, day) : null;
  const rental = listingMode === "rent";
  const from = date || (rental && duration > 1 ? day : "");
  const until = from && rental && duration > 1
    ? new Date(Date.parse(from) + (duration - 1) * 86400000).toISOString().slice(0,10) : from;
  const matches = items.filter((i) => {
    if (view === "My requests") return !i.mine && i.bookings.length > 0;
    if (view === "My listings") return i.mine;
    if (view === "Review queue") return !i.mine && i.status === "In review";
    return (
      i.status === "Listed" &&
      i.end >= day &&
      (!partners || !!i.organizationName) &&
      (!donated || i.charity === true) &&
      (!category || i.shape === category) &&
      (!recovery || ortho.includes(i.shape)) &&
      (i.mode || "rent") === listingMode &&
      (!free || !i.rate) &&
      (!budget || i.rate * (rental ? duration : 1) <= Number(budget)) &&
      (!from ||
        (i.start <= from &&
          until <= i.end &&
          !i.reserved.some(r => i.mode === "sale" || personal(i.shape) || (r.start <= until && from <= r.end)))) &&
      matchesQuery(i.shape, i.title, i.city, i.area, categories[i.shape], i.organizationName || "")
    );
  });
  const visible = view === "Browse" && area ? matches.filter(i => areaKey(i) === area) : matches;
  if (view === "Browse" && order === "price")
    visible.sort((a, b) => a.rate - b.rate);
  if (view === "Browse" && order === "ending")
    visible.sort((a, b) => a.end.localeCompare(b.end));
  function button(i: Item, action: string, text: string, b?: Booking) {
    return (
      <button
        className="secondary"
        disabled={busy}
        aria-describedby={"equipment-" + i.id}
        onClick={() =>
          void act(action, {
            id: i.id,
            booking: b?.id,
            ...(action === "reconfirm" ? { ownerConfirmed: true } : {}),
          })
        }
      >
        {text}
      </button>
    );
  }
  function ticket(i: Item, b: Booking) {
    const waiting = i.mine && b.state === "Approved" && b.deliveryStatus !== "Dispatched";
    const stillOut = waiting && i.bookings.some(other =>
      other.state === "Collected" || other.state === "Return requested" ||
      (other.state === "Approved" && other.deliveryStatus === "Dispatched"));
    const expired = i.mode !== "sale" && day > b.end;
    const canHandOver = waiting && !stillOut && !expired && b.start <= day;
    return (
      <section className="rental-ticket" key={b.id} id={"rent-booking-" + b.id} tabIndex={-1}
        aria-label={i.title + " · " + copy("Request") + " " + b.id.slice(0,6) + " · " + b.state}>
        <div className="row">
          <strong>
            {copy("Request")} {b.id.slice(0, 6)}
          </strong>
          <span className="badge">{b.state}</span>
        </div>
        <p>
          {range(b)} · {amount((i.mode === "sale" ? 1 : days(b)) * i.rate)}
        </p>
        {b.state === "Pending" && <p>Preferred handover: {b.preference === "delivery" ? "Delivery" : "Pickup"}</p>}
        {b.checkedOn && <p>{t("Owner check recorded", "मालिक की जाँच दर्ज")} · {formatDate(b.checkedOn)}</p>}
        {b.pickup && (
          <p>
            {copy("Pickup ·")} {b.pickup}
          </p>
        )}
        {b.handoff === "delivery" && b.state === "Returned" && !b.deliveryStatus && (
          <p>{t("Owner confirmed physical return before receipt was recorded.", "डिलीवरी की पुष्टि से पहले मालिक ने उपकरण वापस मिलने की पुष्टि की।")}</p>
        )}
        {b.handoff === "delivery" && b.deliveryStatus && (
          <section aria-label="Delivery tracking">
            <h3>{t("Delivery status","डिलीवरी की स्थिति")}</h3>
            {b.deliveryStatus === "Dispatched" && b.state === "Approved" && <p>
              {i.mine ? t("In transit. Wait for the recipient to confirm delivery.", "रास्ते में है। पाने वाले की पुष्टि का इंतज़ार करें।")
                : t("In transit. Confirm only after you receive and check the item.", "रास्ते में है। उपकरण मिलने और जाँचने के बाद ही पुष्टि करें।")}
            </p>}
            <p>{b.courier === "porter" ? "Porter" : b.courier === "uber" ? "Uber Parcel" : b.courier === "other" ? "External courier" : "Owner delivery"}</p>
            {b.courier && b.courier !== "owner" && <CourierOptions />}
            <ol>
              {["Preparing", "Dispatched", "Received"].map((step, n) => (
                <li
                  key={step}
                  aria-current={step === b.deliveryStatus ? "step" : undefined}
                >
                  {step}
                  {["Preparing", "Dispatched", "Received"].indexOf(
                    b.deliveryStatus || "",
                  ) >= n
                    ? " · Recorded"
                    : " · Pending"}
                </li>
              ))}
            </ol>
            <p>
              Updated by the owner and recipient; not a courier integration.
            </p>
            {b.state === "Approved" && b.deliveryStatus === "Dispatched" && (!b.courier || b.courier === "owner") && (
              <DeliveryLocation item={i} booking={b} />
            )}
          </section>
        )}
        {b.state === "Approved" && b.handoff !== "delivery" && (
          <p>
            {copy(
              "Match the request number at pickup. The owner records collection.",
            )}
          </p>
        )}
        {i.mine && i.mode !== "sale" && b.state === "Approved" && b.deliveryStatus === "Dispatched" && (
          <details>
            <summary>{t("Did this rental come back without a receipt?", "क्या बिना डिलीवरी पुष्टि के उपकरण वापस आया?")}</summary>
            <form onSubmit={e => {
              e.preventDefault();
              if (new FormData(e.currentTarget).get("returned") === "yes")
                void act("recover", { id: i.id, booking: b.id, physicallyReturned: true });
            }}>
              <label className="check">
                <input required type="checkbox" name="returned" value="yes" disabled={busy} />
                {t("I have the item back in my possession. This ends tracking and closes this rental.", "उपकरण मुझे वापस मिल गया है। इससे ट्रैकिंग और यह बुकिंग बंद होगी।")}
              </label>
              <button className="secondary" type="submit" disabled={busy}>{t("Record physical return", "वापसी दर्ज करें")}</button>
            </form>
          </details>
        )}
        {waiting && (expired || stillOut || b.start > day) && (
          <p>{expired
            ? t("Rental dates passed. Cancel this booking before arranging new dates.", "किराये की तारीखें निकल गई हैं। नई तारीखें तय करने से पहले यह बुकिंग रद्द करें।")
            : stillOut
              ? t("This item is still out. Confirm its return before the next handover.", "उपकरण अभी वापस नहीं आया है। अगली बार देने से पहले वापसी की पुष्टि करें।")
              : t("Handover starts on ", "उपकरण देने की तारीख ") + formatDate(b.start) + " IST"}
          </p>
        )}
        {b.state === "Pending" && b.start < today() && (
          <p>
            {copy("Start date passed.")}{" "}
            {i.mine
              ? copy("Decline this request.")
              : copy("Cancel and choose new dates.")}
          </p>
        )}
        <div className="row">
          {i.mine && b.state === "Pending" && (
            <>
              {i.status === "Listed" && b.start >= today() && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    edit({ action: "approve", item: i, booking: b })
                  }
                  id={"rent-approve-" + b.id}
                >
                  {copy("Approve")}
                </button>
              )}
              {button(i, "decline", "Decline", b)}
            </>
          )}
          {canHandOver && i.mode !== "sale" && (
            <form className="handover-check" onSubmit={e => {
              e.preventDefault();
              if (new FormData(e.currentTarget).get("ready") === "yes")
                void act(b.handoff === "delivery" ? "dispatch" : "collect", { id: i.id, booking: b.id, readyForUse: true });
            }}>
              <label className="check">
                <input name="ready" value="yes" type="checkbox" required disabled={busy} />
                {personal(i.shape)
                  ? t("I checked this item is new and unused for this one recipient.", "मैंने जाँचा है कि यह उपकरण नया है और केवल इसी व्यक्ति के लिए है।")
                  : t("I checked the item works, is suitable for sharing and was prepared according to the manufacturer’s cleaning instructions.", "मैंने उपकरण की कार्यक्षमता, साझा उपयोग की अनुमति और निर्माता के निर्देशों के अनुसार सफ़ाई की जाँच की है।")}
              </label>
              <button className="secondary" type="submit" disabled={busy}>
                {b.handoff === "delivery" ? t("Mark dispatched","भेज दिया") : t("Mark collected","सौंप दिया")}
              </button>
            </form>
          )}
          {canHandOver && i.mode === "sale" && b.handoff !== "delivery" &&
            button(i, "collect", "Mark collected", b)}
          {canHandOver && i.mode === "sale" && b.deliveryStatus === "Preparing" &&
            button(i, "dispatch", "Mark dispatched", b)}
          {!i.mine &&
            b.state === "Approved" &&
            b.deliveryStatus === "Dispatched" &&
            button(i, "delivered", "Confirm delivery received", b)}
          {((!i.mine && b.state === "Pending") ||
            (b.state === "Approved" && b.deliveryStatus !== "Dispatched")) &&
            button(i, "cancel", "Cancel booking", b)}
          {!i.mine &&
            b.state === "Collected" &&
            button(i, "return", "Request return", b)}
          {i.mine &&
            ["Collected", "Return requested"].includes(b.state) &&
            button(i, "confirm", "Confirm return", b)}
        </div>
      </section>
    );
  }
  return (
    <section className={simple ? "market rentals rent-simple" : "market rentals"}>
      <div className="rental-intro">
        <div>
          <span className="badge">{copy("Member marketplace")}</span>
          <h1>{copy("Assistive equipment")}</h1>
          <p>
            {copy(
              "Find rentals, free loans and member resale listings near you.",
            )}
          </p>
        </div>
        {!editor && eligible === true && (
          <button
            className="primary"
            disabled={busy}
            id="rent-create"
            onClick={() => edit({ action: "create" })}
          >
            <Plus size={18} />
            {copy("List equipment")}
          </button>
        )}
      </div>
      {eligible !== true && !busy && (
        <p>
          {eligible === false
            ? "Only verified members or approved organizations can list equipment."
            : "Listing eligibility could not be confirmed. Refresh to check again."}{" "}
          <Link to="/profile">Verify your account</Link>
          {" · "}
          <Link to="/organizations">Organization portal</Link>
        </p>
      )}
      <button className="secondary" type="button" aria-pressed={simple} onClick={() => setSimple(!simple)}>
        {t("Simple view", "सरल दृश्य")}
      </button>
      {simple && <p>{t("One item per row. Search, choose dates and review the total before sending a request.", "एक पंक्ति में एक उपकरण। खोजें, तारीखें चुनें और अनुरोध भेजने से पहले कुल किराया देखें।")}</p>}
      <div className="equipment-journeys">
        <Link to="/organizations"><strong>For institutes & hospitals</strong><span>Register your organization, then list only surplus equipment.</span></Link>
        <Link to="/marketplace"><strong>Shop Marketplace</strong><span>Shops and manufacturers list products separately here.</span></Link>
        <Link to="/donate"><strong>Donate equipment</strong><span>Give unused equipment a second life.</span></Link>
      </div>
      <p className="rent-note">
        {copy(
          "Pickup or owner-arranged delivery. Check condition and suitability before accepting. No online payments or courier booking.",
        )}
      </p>
      {editor ? (
        <div
          ref={editorTop}
          tabIndex={-1}
          role="region"
          aria-labelledby="rental-form-title"
        >
          <ListingForm
            editor={editor}
            busy={busy}
            save={(data) => void act(editor.action, data)}
            cancel={() => edit(null)}
          />
        </div>
      ) : (
        <>
          <nav className="row" aria-label="Equipment marketplace">
            {views.map((v) => (
              <button
                className={v === view ? "primary" : "secondary"}
                key={v}
                aria-pressed={v === view}
                disabled={busy}
                onClick={() => {
                  setView(v);
                  edit(null);
                }}
              >
                {v}
              </button>
            ))}
            <button className="secondary" onClick={refresh} disabled={busy}>
              <RefreshCw size={17} />
              {copy("Refresh")}
            </button>
          </nav>
          {stock && (
            <section className="owner-inventory" aria-labelledby="inventory-title">
              <h2 id="inventory-title">{t("Your inventory", "आपके उपकरण")}</h2>
              <dl>
                <div><dt>{t("Unbooked rentals today", "आज बिना बुकिंग के उपकरण")}</dt><dd>{stock.open}</dd></div>
                <div><dt>{t("Pending requests", "लंबित अनुरोध")}</dt><dd>{stock.pending}</dd></div>
                <div><dt>{t("Awaiting review", "जाँच जारी")}</dt><dd>{stock.review}</dd></div>
                <div><dt>{t("Overdue rentals", "वापसी में देरी")}</dt><dd>{stock.overdue}</dd></div>
                <div><dt>{t("Paused listings", "रोकी गई लिस्टिंग")}</dt><dd>{stock.paused}</dd></div>
              </dl>
              <p>{formatDate(day)} IST · {t("List each spare item once. Pending requests don’t reserve it. Check the item before approving a request.", "हर अतिरिक्त उपकरण एक बार जोड़ें। लंबित अनुरोध से बुकिंग नहीं होती। मंज़ूरी से पहले उपकरण जाँचें।")}</p>
            </section>
          )}
          {view === "Browse" && (
            <div className="equipment-shortcuts">
              <button type="button" className="secondary" disabled={busy} onClick={() => result.current?.focus()}>
                {t("Skip to rental and resale results", "सीधे नतीजों पर जाएँ")}
              </button>
              <button type="button" className="secondary" onClick={() => document.getElementById("rent-search")?.focus()}>
                {t("Search by name or city", "नाम या शहर से खोजें")}
              </button>
            </div>
          )}
          {view === "Browse" && (
            <label className="secondLifeFilter">
              <input type="checkbox" checked={partners} onChange={e => setPartners(e.target.checked)} />
              {t("Only items listed by organizations", "सिर्फ़ संस्थाओं के सूचीबद्ध उपकरण")}
            </label>
          )}
          {view === "Browse" && (
            <div className="equipment-shelves">
              <div className="equipment-search-panel">
              <label className="search">
                {copy("Search by item or city")}
                <input
                  id="rent-search"
                  type="search"
                  value={query}
                  placeholder={t("Wheelchair, Kanpur…", "व्हीलचेयर, कानपुर…")}
                  onChange={(e) => { setQuery(e.target.value); selectArea(""); setLocationMessage(""); }}
                />
              </label>
                <VoiceSearch inputId="rent-search" query={query} apply={text => {
                  setQuery(text);
                  selectArea("");
                  setLocationMessage("");
                }} />
              </div>
              <div className="equipment-mode" role="group" aria-label="Listing type">
                {([["rent",t("Rent or borrow","किराये या उधार पर लें")],["sale",t("Resale","पुराना खरीदें")]] as const).map(([key,label]) => <button type="button" key={key} aria-pressed={listingMode===key} onClick={()=>{ setListingMode(key); selectArea(""); setBudget(""); if (key === "sale") showDonated(false); }}>{label}</button>)}
              </div>
              {rental ? (
                <label className="secondLifeFilter">
                  <input type="checkbox" checked={donated} onChange={e => showDonated(e.target.checked)} />{" "}
                  Second Life · {copy("Donated equipment only")}
                </label>
              ) : (
                <p>{t("For donated equipment, choose Rent or borrow.", "दान किए गए उपकरणों के लिए किराये या उधार का विकल्प चुनें।")}</p>
              )}
              <section className="rent-plan">
                <h2>{t("Plan your recovery equipment", "ज़रूरत के हिसाब से उपकरण खोजें")}</h2>
                <label className="check"><input type="checkbox" checked={recovery} onChange={e=>{setRecovery(e.target.checked); setCategory("");}} />
                  {t("Orthopaedic and mobility aids only","सिर्फ़ ऑर्थोपेडिक और चलने के उपकरण")}
                </label>
                <div className="rent-pair">
                  <label>
                    {copy("Available on")}
                    <input
                      type="date"
                      min={today()}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </label>
                  {rental && <label>{t("Rental duration","किराये की अवधि")}
                    <select value={duration} onChange={e => setDuration(Number(e.target.value))}>
                      {[1,7,14,30].map(n=><option key={n} value={n}>{n} {t(n === 1 ? "day" : "days","दिन")}</option>)}
                    </select>
                  </label>}
                  <label>{t("Maximum total (₹)","अधिकतम कुल खर्च (₹)")}
                    <input type="number" inputMode="numeric" min="0" value={budget} onChange={e => setBudget(e.target.value)} />
                  </label>
                </div>
                {rental && duration > 1 && <p>{formatDate(from)} – {formatDate(until)} · {t("The total excludes delivery.","डिलीवरी का खर्च अलग है।")}</p>}
                <p>{t("Ask a qualified professional about fitting and suitability. Never share a single-patient or custom-fitted device.","सही फ़िट और उपयोग के लिए विशेषज्ञ से पूछें। एक मरीज या विशेष नाप के उपकरण साझा न करें।")}</p>
              </section>
              <button type="button" className="secondary" disabled={busy}
                onClick={() => result.current?.focus()}>{t("Show matching listings", "मिलते उपकरण दिखाएँ")}</button>
              {!simple && <div className="equipment-categories" role="group" aria-label="Quick categories">
                {(["chair","cane","walker","crutch","scooter","rollator","bed","power","lumbar","neck","knee","commode","braille"] as const).filter(key => !recovery || ortho.includes(key)).map(key => <button type="button" aria-pressed={category===key} key={key} onClick={()=>setCategory(category===key?"":key)}><div aria-hidden="true"><Art item={{shape:key}}/></div><span>{categories[key]}</span></button>)}
              </div>}
            </div>
          )}
          {view === "Browse" && !busy && !error && <RentalMap items={matches} area={area} select={selectArea} />}
          {view === "Browse" && (
            <div className="filters">
              <button type="button" disabled={locating} onClick={nearby}>
                <MapPin size={17} aria-hidden />
                {locating ? "Checking location…" : "Use my location"}
              </button>
              <p role="status">{locationMessage}</p>
              <details className="rent-options">
                <summary>
                  {copy("More filters")}
                  {(category || date || free || order !== "default") &&
                    copy(" · active")}
                </summary>
                <div className="rent-pair">
                  <label>
                    {copy("Category")}
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">{copy("All categories")}</option>
                      {Object.entries(categories).filter(([key]) => !recovery || ortho.includes(key)).map(([key, text]) => (
                        <option key={key} value={key}>
                          {text}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Sort listings", "क्रम चुनें")}
                    <select
                      value={order}
                      onChange={(e) => sortBy(e.target.value)}
                    >
                      <option value="default">
                        {t("Default order", "सामान्य क्रम")}
                      </option>
                      <option value="price">
                        {t("Lowest listed price first (check unit)", "सबसे कम सूचीबद्ध मूल्य पहले (इकाई देखें)")}
                      </option>
                      <option value="ending">
                        {t("Ending soonest", "जल्द समाप्त होने वाले पहले")}
                      </option>
                    </select>
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={free}
                      onChange={(e) => setFree(e.target.checked)}
                    />
                    {copy("Free only")}
                  </label>
                </div>
                <button
                  className="reset"
                  onClick={() => {
                    setDate("");
                    setListingMode("rent");
                    setRecovery(false);
                    setDuration(1);
                    setBudget("");
                    selectArea("");
                    setLocationMessage("");
                    setFree(false);
                    setPartners(false);
                    sortBy("default");
                    showDonated(false);
                    setCategory("");
                    setQuery("");
                  }}
                >
                  {copy("Reset filters")}
                </button>
              </details>
            </div>
          )}
        </>
      )}
      <div ref={result} tabIndex={-1} className="equipment-target" role="group"
        aria-label={t("Equipment results", "उपकरण के नतीजे")} aria-describedby="rent-status">
        <div id="rent-status" role="status" aria-atomic="true">
          {busy ? copy("Updating equipment…") : !error && !editor && <>
            {notice && <p>{notice}</p>}
            {view === "Browse" && <p>
              {t("Matching member listings", "मिलती हुई सदस्य लिस्टिंग")} · {visible.length}
              {area && " · " + area}
              {rental && duration > 1 && " · " + duration + t(" days", " दिन")}
              {budget && " · " + t("Budget up to ", "अधिकतम बजट ") + "₹" + budget}
            </p>}
          </>}
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      {!editor && !busy && !error && !visible.length && (
        <div className="panel rent-empty">
          <PackageOpen size={40} />
          <h2>
            {view === "Browse"
              ? copy("No matching equipment")
              : view === "My listings"
                ? copy("No listings yet")
                : view === "Review queue"
                  ? copy("No listings awaiting review")
                  : copy("No requests yet")}
          </h2>
          <p>
            {view === "Browse"
              ? donated
                ? "No donated equipment matches right now. Turn off Second Life to see other listings."
                : copy("Try different filters or list equipment you can share.")
              : view === "My listings"
                ? copy("Choose List equipment to get started.")
                : view === "My requests"
                  ? copy("Choose an item in Browse to request dates.")
                  : copy("New submissions will appear here.")}
          </p>
        </div>
      )}
      {!editor && (
        <div className="inventory">
          {visible.map((i) => (
            <article key={i.id} id={"rent-listing-" + i.id} tabIndex={-1} aria-labelledby={"equipment-" + i.id}>
              <Art item={i} />
              <div className="summary">
                <div className="row">
                  <span className="badge">
                    {i.charity ? "Donated · Free" : i.mode === "sale" ? "Resale · " + i.status : i.status}
                  </span>
                  <strong id={duration > 1 && rental ? undefined : "rent-cost-" + i.id}>
                    {amount(i.rate)}
                    {i.rate ? (i.mode === "sale" ? " total" : copy("/day")) : ""}
                  </strong>
                </div>
                <h2 id={"equipment-" + i.id}>{i.title}</h2>
                {view === "Browse" && rental && duration > 1 && <strong id={"rent-cost-" + i.id}>{duration} {t("days","दिन")} · {amount(i.rate * duration)}</strong>}
                {i.confirmedOn ? (
                  <p>
                    {i.charity
                      ? t("Staff checked", "स्टाफ़ जाँच")
                      : t("Owner confirmed", "मालिक की पुष्टि")}{" "}
                    · {formatDate(i.confirmedOn)}
                  </p>
                ) : (
                  <p>{t("Availability unconfirmed", "उपलब्धता की पुष्टि बाकी")}</p>
                )}
                {view === "My listings" &&
                  i.mine &&
                  i.end >= day &&
                  i.status !== "Rejected" && i.status !== "Sold" &&
                  !(personal(i.shape) && i.bookings.some(b => b.state === "Returned")) &&
                  i.confirmedOn !== today() &&
                  button(
                    i,
                    "reconfirm",
                    t(
                      "I confirm this item is available",
                      "मैं इस उपकरण की उपलब्धता की पुष्टि करता हूँ",
                    ),
                  )}
                <p>
                  {categories[i.shape]} · {i.condition}
                  {personal(i.shape) && <strong>{t(" · New only · One recipient", " · केवल नया · एक व्यक्ति")}</strong>}
                  {i.organizationName && <span> · Organization at listing: {i.organizationName}</span>}
                </p>
                <p id={"rent-area-" + i.id}>
                  <MapPin size={16} aria-hidden />
                  {i.area}, {i.city}
                </p>
                <p>
                  <CalendarDays size={16} />
                  {range(i)}
                </p>
                {view === "Browse" &&
                  (i.mine ? (
                    <span>{copy("Your listing")}</span>
                  ) : i.bookings.some(open) ? (
                    <button
                      className="secondary"
                      onClick={() => setView("My requests")}
                    >
                      {copy("View my request")}
                    </button>
                  ) : (
                    <button
                      className="primary"
                      disabled={busy}
                      id={"rent-request-" + i.id}
                      aria-describedby={"equipment-" + i.id + " rent-area-" + i.id + " rent-cost-" + i.id}
                      onClick={() => edit({ action: "request", item: i, date: from, until })}
                    >
                      {i.mode === "sale" ? "Request to buy" : copy("Request dates")} <ArrowRight size={17} />
                    </button>
                  ))}
                {view === "My listings" &&
                  i.status === "Listed" &&
                  button(i, "pause", "Pause listing")}
                {view === "My listings" &&
                  i.status === "Paused" && !(personal(i.shape) && i.bookings.some(b => b.state === "Returned")) &&
                  i.confirmedOn &&
                  i.end >= day &&
                  button(i, "resume", "Resume listing")}
                {view === "Review queue" && (
                  <div className="row">
                    {i.confirmedOn &&
                      i.end >= day &&
                      button(i, "publish", "Publish")}
                    {button(i, "reject", "Reject")}
                  </div>
                )}
                {(view === "My listings" || view === "My requests") &&
                  i.bookings.map((b) => ticket(i, b))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
export default function Rentals() {
  const copy = useCopy();
  const { t } = useLang();

  const user = useMemberProfile(connected);
  const [params] = useSearchParams();
  const signIn = supportSignIn(params.get("source") === "second-life" ? "/equipment?source=second-life"
    : params.get("view") === "mine" ? "/equipment?view=mine" : "/equipment");
  const example = !params.has("view") && !params.has("source") && catalog.some(x => x.id === params.get("item"));
  const [practice, setPractice] = useState(example);
  const demoKey = example ? params.get("item") : null;
  useEffect(() => { setPractice(!!demoKey); }, [demoKey]);
  if (user === "loading")
    return <p role="status">{copy("Opening marketplace…")}</p>;
  if (user === "unavailable")
    return (
      <p role="alert">
        {copy("Unable to load your account.")}{" "}
        <Link to={signIn}>{copy("Check sign-in")}</Link>
      </p>
    );
  if (user === "guest" && params.get("source") === "second-life")
    return (
      <section className="panel">
        <h1>Abiliti360 Second Life</h1>
        <p>
          Sign in to browse donated equipment for free lending. Availability
          depends on local donations.
        </p>
        <div className="actions">
          <Link className="primary" to={signIn}>
            Sign in
          </Link>
          <Link to="/donate">Donate equipment</Link>
        </div>
      </section>
    );
  if (user === "guest")
    return (
      <>
        {connected && (
          <section className="panel">
            <h1>{t("Find or lend equipment", "उपकरण खोजें या उधार दें")}</h1>
            <p>{t("Need a walker for a few weeks? Compare local rental costs before buying. Have equipment you no longer need? Offer it for rent or lend it free.","कुछ हफ़्तों के लिए वॉकर चाहिए? खरीदने से पहले अपने इलाके का किराया देखें। ज़रूरत पूरी हो गई हो तो उपकरण किराये पर या मुफ़्त उधार दें।")}</p>
            <Link className="primary" to={signIn}>
              {copy("Sign in for real listings")}
            </Link>{" "}
            {t(
              "Sign in to check dates or offer an item. Practice listings are fictional and cannot be booked.",
              "तारीखें देखने या उपकरण देने के लिए साइन इन करें। अभ्यास के काल्पनिक उपकरण बुक नहीं किए जा सकते।",
            )}
          </section>
        )}
        <div className="equipment-journeys">
          <Link to={signIn}><strong>Member marketplace</strong><span>Sign in to request rentals and resale equipment.</span></Link>
          <Link to="/organizations"><strong>Institutes and hospitals</strong><span>Apply to share surplus equipment.</span></Link>
          <Link to="/marketplace"><strong>Shop Marketplace</strong><span>Buy from shops or submit a product for review.</span></Link>
        </div>
        {connected && <button type="button" className="secondary" aria-expanded={practice} onClick={() => setPractice(!practice)}>
          {practice ? t("Hide practice examples", "अभ्यास छिपाएँ") : t("Try fictional examples", "काल्पनिक उदाहरण आज़माएँ")}
        </button>}
        {(!connected || practice) && <Equipment key={demoKey} embedded={connected} />}
      </>
    );
  return (
    <Marketplace
      staff={user.groups.some(
        (g) => g === "Moderator" || g === "Administrator",
      )}
    />
  );
}


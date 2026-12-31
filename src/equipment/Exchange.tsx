import { VoiceSearch } from "./VoiceSearch";
import { equipmentSearch } from "./search";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, HeartHandshake, Store } from "lucide-react";
import { useMemberProfile } from "../account/useMemberProfile";
import { useLang } from "../language";
import { Photo, PhotoInput } from "./Photo";
import { api, categories, connected, RentalError } from "./rentals";
import "./market.css";
import "./rentals.css";
type Shape = keyof typeof categories;
type Offer = {
  id: string;
  kind: "donate" | "suggest";
  mine: boolean;
  title: string;
  shape: Shape;
  status: string;
  condition?: string;
  point?: string;
  city?: string;
  area?: string;
  photo?: string;
  brand?: string;
  url?: string;
  affiliate?: string;
};
type Product = {
  title: string;
  brand: string;
  shape: Shape;
  url: string;
  detail: string;
  affiliate?: string;
  photo?: string;
  image?: string;
};
const products: Product[] = [
  {
    title: "EcoMove electric wheelchair",
    brand: "EverActiv",
    shape: "power",
    detail: "Foldable frame with joystick control and a lithium-ion battery.",
    url: "https://www.everactiv.in/products/ecomove-foldable-electric-wheelchair",
  },
  {
    title: "Envision Glasses",
    brand: "Envision",
    shape: "glasses",
    detail: "Wearable AI for reading text and describing surroundings.",
    url: "https://www.letsenvision.com/glasses/home",
  },
  {
    title: "Lumbo Sacral Belt",
    brand: "Tynor",
    shape: "lumbar",
    detail: "Lower back support. Check the sizing chart and fastening system.",
    url: "https://www.tynorstore.com/products/lumbo-sacral-belt-black",
  },
  {
    title: "NeoBolt",
    brand: "NeoMotion",
    shape: "power",
    image: "neo",
    detail: "Outdoor power attachment for a compatible NeoFly wheelchair.",
    url: "https://www.neomotion.in/neobolt",
  },
  {
    title: "Annie",
    brand: "Thinkerbell Labs",
    shape: "braille",
    detail: "Interactive Braille reading, writing and typing practice.",
    url: "https://www.thinkerbelllabs.com/annie",
  },
  {
    title: "Soft cervical collar",
    brand: "Tynor",
    shape: "neck",
    detail:
      "Neck support in multiple sizes. Ask a clinician about fit and use.",
    url: "https://www.tynorstore.com/collections/neck/products/cervical-collar-soft",
  },
  {
    title: "Motorised wheel chair · TD2A25",
    brand: "ALIMCO",
    shape: "power",
    image: "example",
    detail:
      "Manufacturer specification sheet (PDF). Confirm current models and supply directly with ALIMCO.",
    url: "https://alimco.in/WriteReadData/UserFiles/file/motorised_wheel_chair%281%29.pdf",
  },
  {
    title: "Auto Fold electric wheelchair",
    brand: "Esleh",
    shape: "power",
    image: "example",
    detail:
      "Automatic folding design. Ask about service coverage and folded dimensions.",
    url: "https://www.esleh.com/product/esleh-auto-fold-electric-wheelchair/",
  },
  {
    title: "Smart Vision Glasses",
    brand: "SHG Technologies",
    shape: "glasses",
    image: "example",
    detail: "AI reading assistance with Indian language support.",
    url: "https://shgtechnologies.com/products/smart-vision-glasses",
  },
  {
    title: "Taylor’s Brace",
    brand: "Tynor",
    shape: "back",
    detail: "Structured spinal support. Discuss fitting with an orthotist.",
    url: "https://www.tynorstore.com/collections/back/products/taylors-brace",
  },
  {
    title: "Walker Foldable Ergo",
    brand: "Tynor",
    shape: "walker",
    detail: "Folding walking frame. Review dimensions and grip style.",
    url: "https://www.tynorstore.com/collections/leg/products/walker-foldable-ergo",
  },
  {
    title: "Adjustable elbow crutch",
    brand: "Tynor",
    shape: "crutch",
    detail: "Forearm support with adjustable height.",
    url: "https://www.tynorstore.com/products/elbow-crutch-adjustable",
  },
  {
    title: "Naída Lumity",
    brand: "Phonak",
    shape: "hearing",
    detail:
      "Behind-the-ear hearing device range. Consult an audiologist for selection and fitting.",
    url: "https://www.phonak.com/en-in/hearing-devices/hearing-aids/naida-l",
  },
  {
    title: "Standard wheelchair",
    brand: "Tynor",
    shape: "chair",
    detail: "Manual wheelchair. Compare the seat width and folded size.",
    url: "https://www.tynorstore.com/products/wheelchair-standard",
  },
];
const conditions = ["New", "Like new", "Good", "Used", "Needs repair"];
const groups: Record<string, Shape[]> = {
  Mobility: ["scooter", "rollator", "power", "chair", "walker", "cane", "crutch", "ramp", "transfer"],
  "Vision & Braille": ["glasses", "braille", "display", "magnifier", "clock"],
  "Belts & braces": ["neck", "lumbar", "back", "knee", "wrist"],
  Hearing: ["hearing", "loop", "alert"],
  "Communication & controls": ["board", "switch", "keyboard"],
  "Daily living": ["bed", "seat", "rail", "cutlery", "cushion"],
  "Other aids": ["commode", "stretcher", "other"],
};
function Catalogue({ extra }: { extra: Product[] }) {
  const [q, search] = useState(""),
    [group, filter] = useState("");
  const { t } = useLang();
  const aids: Partial<Record<Shape, string>> = {
    magnifier: "Check lens size and magnification.",
    display: "Check cell count and screen reader support.",
    clock: "Check spoken languages and volume controls.",
    loop: "Check receiver and venue compatibility.",
    alert: "Compare vibration and flash settings.",
    board: "Compare symbol size and language options.",
    switch: "Check activation force and connector type.",
    keyboard: "Compare key spacing, contrast and layout.",
    seat: "Check dimensions and mounting method.",
    rail: "Check wall compatibility with an installer.",
    cushion: "Check wheelchair seat dimensions and cover.",
    cutlery: "Compare handle sizes and grip styles.",
  };
  const matches = (Object.keys(aids) as Shape[]).filter(
    (k) =>
      (!group || groups[group].includes(k)) &&
      categories[k].toLowerCase().includes(q.trim().toLowerCase()),
  );
  const matchesQuery = equipmentSearch(q);
  const list = [...products, ...extra].filter(
    (p) =>
      (!group || groups[group].includes(p.shape)) &&
      matchesQuery(p.shape,
        p.title,
        p.brand,
        p.detail,
        categories[p.shape],
        p.shape === "neck"
          ? "neck belt cervical"
          : p.shape === "lumbar"
            ? "back belt"
            : p.shape === "glasses"
              ? "ai glasses"
              : p.shape === "power"
                ? "automatic wheelchair"
                : "",
      ),
  );
  return (
    <>
      <div className="eqSearch">
        <label>
          {t("Search products or brands", "उत्पाद या ब्रांड खोजें")}
          <input
            type="search"
            id="shop-search"
            placeholder={t("Try ALIMCO, AI glasses or neck belt", "जैसे ALIMCO, चश्मा या गर्दन की बेल्ट")}
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <label>
          {t("Category","श्रेणी")}
          <select value={group} onChange={(e) => filter(e.target.value)}>
            <option value="">All products</option>
            {Object.keys(groups).map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      <VoiceSearch inputId="shop-search" query={q} apply={text => {
        search(text);
      }} />
      <div className="equipment-shortcuts">
        <button type="button" className="secondary" onClick={() => document.getElementById("shop-results")?.focus()}>
          {t("Skip to products", "सीधे उत्पादों पर जाएँ")}
        </button>
        <button type="button" className="secondary" onClick={() => { search(""); filter(""); }}>
          {t("Clear shop filters", "दुकान के फ़िल्टर हटाएँ")}
        </button>
      </div>
      <p role="status" aria-atomic="true" id="shop-count">
        {list.length} {t("products","उत्पाद")} ·{" "}
        {list.length
          ? t("Confirm price, stock, service and delivery with the seller.", "विक्रेता से कीमत, उपलब्धता, सर्विस और डिलीवरी की पुष्टि करें।")
          : t("Try a different search or category.", "दूसरा नाम या श्रेणी आज़माएँ।")}
      </p>
      {matches.length > 0 && (
        <details className="aidTypes" open={!!group || !!q.trim()}>
          <summary>
            {t("Explore equipment types", "उपकरण के प्रकार देखें")} ({matches.length}
            )
          </summary>
          <p>
            {t(
              "Comparison tips only. Availability depends on local offers.",
              "तुलना के सुझाव। उपलब्धता स्थानीय ऑफ़र पर निर्भर है।",
            )}
          </p>
          <div>
            {matches.map((k) => (
              <section key={k}>
                <h3>{categories[k]}</h3>
                <p>{aids[k]}</p>
                <Link to={"/donate?type=" + k}>
                  {t("Offer this item", "यह उपकरण दें")} ↗
                </Link>
              </section>
            ))}
          </div>
          <a href="https://www.who.int/publications/i/item/priority-assistive-products-list">
            {t(
              "Further reading · WHO priority assistive products",
              "अधिक जानकारी · WHO की सहायक उपकरण सूची",
            )}{" "}
            ↗
          </a>
        </details>
      )}
      {extra.some((p) => p.affiliate) && (
        <p>Links marked “Affiliate” may earn Abiliti360 a commission.</p>
      )}
      <h2 className="equipment-target" id="shop-results" tabIndex={-1} aria-describedby="shop-count">
        {list.length ? t("Shop products", "दुकान के उत्पाद") : t("No matching products", "कोई उत्पाद नहीं मिला")}
      </h2>
      <div className="eqGrid">
        {list.map((p, i) => (
          <article key={p.url + i}>
            <Photo
              shape={p.image === "example" ? p.shape : p.image || p.shape}
              photo={p.photo}
              example={p.image === "example"}
              label={p.image === "example" ? "" : p.title}
            />
            <div className="eqBody">
              <strong>{p.brand}</strong>
              <h2>{p.title}</h2>
              <p>{p.detail}</p>
              {groups["Belts & braces"].includes(p.shape) && (
                <small>
                  Check fit and suitability with a qualified professional.
                </small>
              )}
              <a
                target="_blank"
                referrerPolicy="no-referrer"
                rel={
                  p.affiliate
                    ? "sponsored noopener noreferrer"
                    : "noopener noreferrer"
                }
                href={p.affiliate || p.url}
              >
                {p.affiliate ? "Affiliate · " : ""}
                {p.brand === "ALIMCO"
                  ? "View specifications (PDF)"
                  : "View product"}
                <span className="sr-only"> {p.title} · {t("Opens in a new tab", "नए टैब में खुलता है")}</span>{" "}
                <ArrowUpRight size={17} aria-hidden />
              </a>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
export default function Exchange({ donate }: { donate: boolean }) {
  const member = useMemberProfile(connected),
    { t } = useLang();
  const signed = typeof member === "object",
    staff =
      signed &&
      member.groups.some((g) => ["Moderator", "Administrator"].includes(g));
  const [rows, set] = useState<Offer[]>([]),
    [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [notice, say] = useState(""),
    [open, toggle] = useState(false);
  async function refresh() {
    let cursor: string | null = null;
    const list: Offer[] = [];
    do {
      const result: { items: Offer[]; cursor: string | null } = await api({
        action: "offers",
        cursor,
      });
      list.push(...result.items);
      cursor = result.cursor;
    } while (cursor);
    set(list.filter((o) => o.kind === (donate ? "donate" : "suggest")));
  }
  async function run(action = "", data: object = {}) {
    if (busy) return;
    lock(true);
    fail("");
    say("");
    try {
      if (action) {
        await api({ ...data, action });
        toggle(false);
        say(
          action === "release"
            ? "Released for free lending. Manage bookings under My listings."
            : action === "donate"
              ? "Donation offered. Check here for a proposed pickup."
              : action === "suggest"
                ? "Product submitted for review."
                : "Status updated.",
        );
      }
      await refresh();
    } catch (e) {
      fail(
        e instanceof RentalError
          ? e.message
          : "Could not confirm the latest status. Refresh before trying again.",
      );
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (signed) void run();
  }, [signed]);
  useEffect(() => {
    if (!donate || !location.hash.startsWith("#gift-")) return;
    const item = document.getElementById(location.hash.slice(1));
    if (item) {
      item.focus({ preventScroll: true });
      item.scrollIntoView({ block: "center" });
    }
  }, [donate, rows]);
  const extra = rows
    .filter((o) => o.status === "Published")
    .map((o) => ({
      ...o,
      url: o.url!,
      brand: o.brand!,
      detail: categories[o.shape] + " · Submitted by a member",
      image: o.photo ? undefined : "example",
    }));
  const mine = rows.filter((o) => o.mine || staff);
  const title = donate
    ? t("Donate Equipment", "उपकरण दान करें")
    : t("Shop Marketplace", "दुकानों का बाज़ार");
  function action(o: Offer, a: string, label: string) {
    return (
      <button
        type="button"
        className="secondary"
        disabled={busy}
        onClick={() => run(a, { id: o.id, point: o.point })}
      >
        {label}
      </button>
    );
  }
  return (
    <section
      className={"exchange market rentals " + (donate ? "giving" : "shopping")}
    >
      <div className="rental-intro">
        <div>
          {donate ? <HeartHandshake size={32} /> : <Store size={32} />}
          {donate && (
            <strong className="lifeName">Abiliti360 Second Life</strong>
          )}
          <h1>{title}</h1>
          <p>
            {donate
              ? t(
                  "Give equipment a second life. If your family is ready to pass on a loved one’s equipment, offer it for free community lending.",
                  "जब आपका परिवार तैयार हो, ज़रूरतमंद लोगों को मुफ़्त इस्तेमाल के लिए उपकरण दान करें।",
                )
              : t(
                  "For shops and manufacturers. List a product for review or compare new equipment on provider websites. Community rentals are separate.",
                  "दुकान और निर्माता अपने उत्पाद जाँच के लिए भेजें। नए उपकरण विक्रेता की साइट पर देखें। किराये के लिए अलग सेक्शन है।",
                )}
          </p>
        </div>
        <div className="actions">
          {signed ? (
            <button className="primary" onClick={() => toggle(!open)}>
              {open
                ? "Close form"
                : donate
                  ? t("Offer equipment", "उपकरण दान का फ़ॉर्म")
                  : t("List a product", "उत्पाद जोड़ें")}
            </button>
          ) : (
            <Link className="primary" to="/account">
              {donate ? "Sign in to donate" : "Sign in to list a product"}
            </Link>
          )}
          {donate ? (
            <Link to="/equipment?source=second-life">
              {t("Find donated equipment", "दान किए गए उपकरण देखें")}
            </Link>
          ) : (
            <Link to="/equipment">{t("Borrow or lend", "उधार लें या दें")}</Link>
          )}
          <Link to={donate ? "/marketplace" : "/donate"}>
            {donate ? "Shop products" : "Donate equipment"}
          </Link>
        </div>
      </div>
      {!donate && <details className="panel">
        <summary>{t("How to list as a shop", "दुकानदार उत्पाद कैसे जोड़ें")}</summary>
        <ol className="giveSteps">
          <li><strong>{t("1 · Prepare","1 · तैयारी")}</strong>{t("Have the brand, product name and official product link ready. Use photos you have permission to share.","ब्रांड, उत्पाद का नाम और आधिकारिक लिंक तैयार रखें। केवल अनुमति वाली फ़ोटो लगाएँ।")}</li>
          <li><strong>{t("2 · Submit","2 · भेजें")}</strong>{t("Sign in, choose List a product and send one product for staff review.","साइन इन करके उत्पाद जोड़ें चुनें। एक बार में एक उत्पाद जाँच के लिए भेजें।")}</li>
          <li><strong>{t("3 · After review","3 · जाँच के बाद")}</strong>{t("Published products link to the seller. Keep prices and stock current on your own website.","प्रकाशित उत्पाद से ग्राहक आपकी वेबसाइट पर जाते हैं। वहाँ कीमत और स्टॉक अपडेट रखें।")}</li>
        </ol>
      </details>}
      {donate && (
        <ol className="giveSteps">
          <li>
            <strong>{t("01 · Offer", "01 · दान")}</strong>
            {t(
              "Share the item, city and neighbourhood. No family history or documents needed.",
              "उपकरण, शहर और मोहल्ले की जानकारी दें। पारिवारिक जानकारी या दस्तावेज़ की ज़रूरत नहीं है।",
            )}
          </li>
          <li>
            <strong>{t("02 · Agree on pickup", "02 · समय तय करें")}</strong>
            {t(
              "Staff may propose a public meeting point and time. Confirm here before travelling. Collection depends on local capacity.",
              "स्टाफ़ किसी सार्वजनिक जगह और समय का सुझाव दे सकता है। जाने से पहले यहीं पुष्टि करें। पिकअप स्थानीय उपलब्धता पर निर्भर है।",
            )}
          </li>
          <li>
            <strong>{t("03 · Check and reuse", "03 · जाँच और उपयोग")}</strong>
            {t(
              "Staff must inspect and clean equipment before listing it for free. Personal supports and hearing devices must be new.",
              "मुफ़्त सूची में जोड़ने से पहले जाँच और सफ़ाई ज़रूरी है। व्यक्तिगत सपोर्ट और सुनने के उपकरण नए होने चाहिए।",
            )}
          </li>
        </ol>
      )}
      {open && (
        <form
          className="panel rental-form"
          onSubmit={(e) =>
            run(donate ? "donate" : "suggest", { ...values(e), consent: true })
          }
        >
          <h2>{donate ? "Request a pickup" : "Submit a product for review"}</h2>
          <label>
            Item name
            <input name="title" required maxLength={80} />
          </label>
          <label>
            Equipment type
            <select
              name="shape"
              defaultValue={
                new URLSearchParams(location.search).get("type") || "chair"
              }
            >
              {Object.entries(categories).map(([k, v]) => (
                <option value={k} key={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {donate ? (
            <>
              <label>
                Condition
                <select name="condition" defaultValue="Good">
                  {conditions.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <div className="rent-pair">
                <label>
                  City
                  <input name="city" required maxLength={60} />
                </label>
                <label>
                  Neighbourhood
                  <input name="area" required maxLength={60} />
                </label>
              </div>
              <p>
                Do not include a home address, phone number or medical
                information. Staff and you can see the pickup details.
              </p>
            </>
          ) : (
            <>
              <label>
                Brand
                <input required name="brand" maxLength={60} />
              </label>
              <label>
                Official product URL
                <input
                  type="url"
                  name="url"
                  required
                  maxLength={500}
                  placeholder="https://…"
                />
              </label>
            </>
          )}
          <PhotoInput />
          <label>
            <input type="checkbox" required />{" "}
            {donate
              ? "I have permission to donate this item and share its photo for free lending."
              : "I have permission to submit this product and its photo. I have used the official seller page."}
          </label>
          <button disabled={busy} className="primary">
            {donate ? "Submit donation" : "Submit product"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <p role="status">{busy ? "Updating…" : notice}</p>
      {signed && (
        <div className="row">
          <h2>
            {staff
              ? "Submissions & review"
              : donate
                ? "My donations"
                : "My submissions"}
          </h2>
          <button className="secondary" disabled={busy} onClick={() => run()}>
            Refresh status
          </button>
        </div>
      )}
      {signed && !mine.length && donate && !busy && (
        <p>No donation requests yet.</p>
      )}
      {mine.map((o) => (
        <article
          key={o.id}
          id={"gift-" + o.id}
          tabIndex={-1}
          className="panel eqOffer"
        >
          <h3>
            {o.title} · {o.status}
          </h3>
          <p>
            {[categories[o.shape], o.condition, o.area, o.city, o.brand]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {donate && <Progress status={o.status} mine={o.mine} />}
          {o.photo && <img width="160" alt={o.title} src={o.photo} />}
          {o.point && (
            <p>
              <strong>
                {o.status === "Confirmed"
                  ? "Confirmed pickup"
                  : "Pickup proposal"}{" "}
                ·{" "}
              </strong>
              {o.point}
            </p>
          )}
          {o.url && <p>{o.url}</p>}
          <div className="actions">
            {o.mine && o.status === "Proposed" && (
              <>
                {action(o, "acceptPickup", "Confirm pickup")}
                {action(o, "reschedule", "Request another time")}
              </>
            )}
            {["Submitted", "Proposed", "Confirmed", "Published"].includes(
              o.status,
            ) &&
              (o.mine
                ? action(o, "withdrawOffer", "Withdraw offer")
                : staff &&
                  action(
                    o,
                    "refuseOffer",
                    o.status === "Published"
                      ? "Remove product"
                      : "Decline offer",
                  ))}
            {staff &&
              !o.mine &&
              o.status === "Confirmed" &&
              action(o, "received", "Mark received")}
            {staff &&
              !o.mine &&
              o.status === "Inspection" &&
              action(o, "retire", "Mark unsuitable")}
          </div>
          {staff &&
            !o.mine &&
            donate &&
            ["Submitted", "Proposed"].includes(o.status) && (
              <form
                onSubmit={(e) => run("propose", { ...values(e), id: o.id })}
              >
                <label>
                  Public pickup point, date and time (IST)
                  <input name="point" required maxLength={120} />
                </label>
                <button className="primary" disabled={busy}>
                  Propose pickup
                </button>
              </form>
            )}
          {staff && !o.mine && o.status === "Inspection" && (
            <form
              onSubmit={(e) =>
                run("release", { ...values(e), id: o.id, checked: true })
              }
            >
              <label>
                Public listing name
                <input
                  name="title"
                  required
                  maxLength={80}
                  defaultValue={o.title}
                />
              </label>
              <label>
                Lending neighbourhood
                <input required name="area" maxLength={60} />
              </label>
              <label>
                Checked condition
                <select name="condition" defaultValue="Good">
                  {conditions.slice(0, 3).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                <input type="checkbox" required /> Inspection, cleaning, safety
                and photo privacy checks complete. Suitable for reuse.
              </label>
              <button disabled={busy} className="primary">
                Release for free lending
              </button>
            </form>
          )}
          {staff && !o.mine && !donate && o.status === "Submitted" && (
            <form
              onSubmit={(e) =>
                run("approveProduct", { ...values(e), id: o.id, checked: true })
              }
            >
              <label>
                Approved affiliate URL (optional, same seller domain)
                <input type="url" name="affiliate" maxLength={500} />
              </label>
              <label>
                <input type="checkbox" required /> I verified the official
                destination, product, photo rights and any affiliate agreement.
              </label>
              <button disabled={busy} className="primary">
                Publish product
              </button>
            </form>
          )}
        </article>
      ))}
      {!donate && <Catalogue extra={extra} />}
    </section>
  );
}
function Progress({ status, mine }: { status: string; mine: boolean }) {
  const { t } = useLang();
  const steps = [
    "Submitted",
    "Proposed",
    "Confirmed",
    "Inspection",
    "Released free",
  ];
  const labels = [
    t("Offered", "दान प्रस्ताव"),
    t("Pickup proposed", "प्रस्तावित समय"),
    t("Confirmed", "पुष्टि"),
    t("Inspection", "जाँच"),
    t("Free lending", "मुफ़्त उपलब्ध"),
  ];
  const at = steps.indexOf(status);
  if (at < 0)
    return <p>{t("Closed. No pickup is scheduled.", "बंद। पिकअप तय नहीं है।")}</p>;
  const next = mine
    ? [
        t(
          "Wait for a local pickup proposal. No trip is confirmed yet.",
          "स्टाफ़ के प्रस्ताव का इंतज़ार करें। अभी पिकअप तय नहीं है।",
        ),
        t(
          "Review the place and time. Confirm or ask for a change.",
          "जगह और समय देखें। पुष्टि करें या नया समय माँगें।",
        ),
        t(
          "Meet at the confirmed point. No payment is required.",
          "तय जगह पर मिलें। भुगतान की ज़रूरत नहीं है।",
        ),
        t(
          "Equipment received. Staff will check suitability for reuse.",
          "उपकरण मिल गया है। स्टाफ़ जाँच करेगा।",
        ),
        t(
          "Thank you. Your item has been listed for free lending.",
          "धन्यवाद। आपका उपकरण मुफ़्त उपयोग के लिए सूचीबद्ध किया गया है।",
        ),
      ]
    : [
        "Propose a public meeting point and time.",
        "Wait for confirmation before collecting.",
        "Mark received only after handover.",
        "Inspect and clean before release.",
        "",
      ];
  return (
    <>
      <ol
        className="giftTrack"
        aria-label={t("Donation progress", "दान की प्रगति")}
      >
        {labels.map((label, index) => (
          <li
            key={index}
            aria-current={index === at ? "step" : undefined}
            className={index <= at ? "reached" : ""}
          >
            {index < at ? "✓ " : index + 1 + ". "}
            {label}
          </li>
        ))}
      </ol>
      <p>{next[at]}</p>
    </>
  );
}

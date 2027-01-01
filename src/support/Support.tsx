import Hynes from "../hynes/Hynes";
import { useIndex } from "../opportunities/live";
import { greeting, isGreeting } from "./aviGreeting";
import { useMemo, useState, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { HostedPlan } from "./HostedPlan";
import { Plan } from "./Plan";
import { Voice } from "./Voice";
import { CardGuide, cardSteps } from "./cards";
import { items } from "../modules";
import { names, desc, useLang } from "../language";
import { rank, topics } from "./guide";
import { Search, ArrowUpRight, Sparkles, LockKeyhole } from "lucide-react";
import { catalog } from "../equipment/catalog";
import { events } from "../discovery/catalog";
import { people } from "../community/model";
import { type Channel, inFeed } from "../opportunities/data";
import "./support.css";

const vocabulary = [
  ["chair", /wheel\s*chair|व्हील\s*चेयर|पहिया कुर्सी/],
  ["cane", /white cane|blind stick|सफेद छड़ी|छड़ी/],
  ["walker", /walker|वॉकर/],
  ["ramp", /ramp|रैंप/],
  ["crutch", /crutch|बैसाखी/],
  ["hearing", /hearing aid|सुनने की मशीन/],
  ["stretcher", /stretcher|स्ट्रेचर/],
] as const;
type Result = { title: string; why: string; to: string; demo?: boolean };
function match(
  raw: string,
  hi: boolean,
  blocked: string[],
  imported: Channel[],
) {
  const q = raw.toLowerCase().normalize("NFC");
  const t = (en: string, h: string) => (hi ? h : en);
  const list: Result[] = [];
  function add(title: string, why: string, to: string, demo = false) {
    list.push({ title, why, to, demo });
  }
  const city = /lucknow|लखनऊ/.test(q)
    ? "Lucknow"
    : /kanpur|कानपुर/.test(q)
      ? "Kanpur"
      : "";
  const shapes = vocabulary
    .filter(([, re]) => re.test(q))
    .map(([shape]) => shape);
  const equipment = shapes.length > 0 || /equipment|उपकरण|mobility aid/.test(q);
  const work =
    /\b(jobs?|careers?|hiring|vacanc\w*|internships?|naukri|nokri|rozgar|rojgaar|remote|twilio|razorpay)\b|नौकरी|रोज़?गार|जॉब|भर्ती/.test(
      q,
    );
  const travel = /train|railway|travel|यात्रा|ट्रेन/.test(q);
  const education = /college|admission|education|पढ़ाई|कॉलेज/.test(q);
  const local = t(
    "Sample cities are Kanpur and Lucknow.",
    "डेमो शहर कानपुर और लखनऊ हैं।",
  );
  if (/brai?ll?e|sign language|\bisl\b|ब्रेल|सांकेतिक/.test(q))
    add(
      t("Sign language & Braille", "सांकेतिक भाषा और ब्रेल"),
      t(
        "Watch videos or practise dot patterns.",
        "वीडियो देखें या बिंदुओं का अभ्यास करें।",
      ),
      "/academy",
    );
  if (/games?|quiz|खेल/.test(q))
    add(
      t("Learning games", "सीखने के खेल"),
      t("Try three untimed challenges.", "बिना समय सीमा के तीन खेल खेलें।"),
      "/games",
    );
  if (/government sites|websites|ai tools|blog|वेबसाइट|ब्लॉग|एआई/.test(q))
    add(
      t("Resource library", "संसाधन पुस्तकालय"),
      t("Explore portals, articles and AI tools.", "पोर्टल, लेख और एआई साधन देखें।"),
      "/guides",
    );
  if (work) {
    add(
      t("Disability employment", "दिव्यांगजनों के लिए रोज़गार"),
      t(
        "Browse dedicated portals and notices. Check each reservation separately.",
        "पोर्टल और सूचनाएँ देखें। हर पद का आरक्षण अलग से जाँचें।",
      ),
      "/jobs?focus",
    );
    const term = [
      "remote",
      "twilio",
      "cloudflare",
      "hackerrank",
      "razorpay",
      "engineer",
      "designer",
      "sales",
      "support",
      "analyst",
      "bengaluru",
      "mumbai",
    ].find((v) => q.includes(v));
    const hits = imported.filter(
      (c) =>
        inFeed(c, Date.now()) &&
        (!term || (c.title + " " + c.area).toLowerCase().includes(term)) &&
        (!city || c.area.toLowerCase().includes(city.toLowerCase())),
    );
    add(
      t("Imported jobs", "बाहरी वेबसाइटों से नौकरियाँ"),
      (hits.length
        ? hits
            .slice(0, 2)
            .map((c) => c.title + " · " + c.area)
            .join(" / ")
        : t(
            "No exact match. Browse all listings.",
            "सटीक मिलान नहीं मिला। सभी सूचनाएँ देखें।",
          )) +
        " · " +
        t("Verify status on the source site.", "मूल वेबसाइट पर स्थिति जाँचें।"),
      "/jobs?feed" +
        (hits.length && (city || term) ? "&role=" + (city || term) : ""),
    );
  }
  if (equipment) {
    const items = catalog.filter(
      (x) =>
        (!city || x.city === city) &&
        (!shapes.length || shapes.some((s) => s === x.shape)) &&
        (!/free|मुफ्त|निःशुल्क/.test(q) || !x.rate) &&
        (!/delivery|घर पर/.test(q) || x.delivery),
    );
    for (const x of items.slice(0, 4))
      add(
        x.name + " · " + x.city,
        x.owner +
          " · " +
          x.area +
          " · " +
          (x.rate
            ? "₹" + x.rate + t(" per day", " प्रति दिन")
            : t("Free loan", "मुफ्त उधार")) +
          " · " +
          (x.wait
            ? t("Waitlist", "प्रतीक्षा सूची")
            : t("Sample availability", "नमूना उपलब्धता")),
        "/equipment?item=" + x.id,
        true,
      );
    if (!items.length)
      add(
        t("No exact equipment match", "सही उपकरण नहीं मिला"),
        local,
        "/equipment",
        true,
      );
    add(
      "ADIP",
      t(
        "Assistive device support. Current intake is unconfirmed. Check with the agency.",
        "सहायक उपकरण योजना। वर्तमान आवेदन की स्थिति एजेंसी से जाँचें।",
      ),
      "/schemes?adip",
    );
  }
  if (/scheme|yojana|pension|udid|योजना|पेंशन|यूडीआईडी/.test(q))
    add(
      t("Government schemes", "सरकारी योजनाएँ"),
      t(
        "Compare documents, eligibility and official links.",
        "पात्रता, दस्तावेज़ और आधिकारिक लिंक देखें।",
      ),
      "/schemes",
    );
  if (education)
    add(
      t("College guide", "कॉलेज की जानकारी"),
      t("Compare fees and campus access.", "फ़ीस और परिसर की सुविधाएँ देखें।"),
      "/education",
    );
  if (/scholarship|छात्रवृत्ति/.test(q))
    add(
      t("Scholarships", "छात्रवृत्ति"),
      t("Filter by study level and income.", "शिक्षा स्तर और आय से खोजें।"),
      "/scholarships",
    );
  if (/learn|roadmap|course|skill|कोर्स|सीख/.test(q))
    add(
      t("Learning roadmap", "सीखने की योजना"),
      t("Choose a goal and assess your skills.", "लक्ष्य चुनें और कौशल जाँचें।"),
      "/learning",
    );
  if (travel)
    add(
      t("Travel assistance", "यात्रा सहायता"),
      t("Find rail assistance and concessions.", "रेल सहायता और रियायतें देखें।"),
      "/travel",
    );
  if (equipment || travel || /volunteer|help|madad|मदद|स्वयंसेवक/.test(q)) {
    const helpers = people.filter(
      (v) =>
        !blocked.includes(v.name) &&
        (!city || v.city === city) &&
        ((!equipment && !travel) ||
          (equipment && v.topic === "Equipment") ||
          (travel && v.topic === "Travel")),
    );
    add(
      t("Volunteer support", "स्वयंसेवक सहायता"),
      helpers
        .map((v) => v.name + " · " + v.city + " · " + v.topic)
        .join(" / ") ||
        t("No matching sample volunteer.", "कोई मिलान नहीं मिला।"),
      "/volunteers" + (city ? "?city=" + city : ""),
      true,
    );
  }
  if (equipment || /camp|event|mela|hackathon|शिविर|मेला|कैंप/.test(q)) {
    const camp = events.find(
      (e) =>
        e.start > Date.now() &&
        (!city || city === e.place.city) &&
        (equipment
          ? e.type === "Equipment camp"
          : work || /mela|मेला/.test(q)
            ? e.type === "Employment fair"
            : /hackathon/.test(q)
              ? e.type === "Hackathon"
              : true),
    );
    add(
      t("Events and camps", "कार्यक्रम और शिविर"),
      camp
        ? camp.name + " · " + camp.place.city + " · " + camp.date
        : t("No matching upcoming sample.", "कोई आगामी नमूना नहीं मिला।"),
      "/events" + (camp ? "?event=" + camp.id : ""),
      true,
    );
  }
  for (const [id, label, , description] of items) {
    if (
      id === "ai" ||
      id === "staff" ||
      list.some((r) => r.to.split("?")[0] === "/" + id)
    )
      continue;
    if (
      [label, names[id], id].some((v) => v && q.includes(v.toLowerCase())) ||
      (id === "account" && /profile|प्रोफ़ाइल|verify|verification|सत्यापन/.test(q))
    )
      add(
        hi ? names[id] || label : label,
        hi ? desc[id] || description : description,
        "/" + id,
      );
  }
  return list;
}
function GuidedAvi() {
  const {hi,t} = useLang();
  const [asked, ask] = useState(false);
  const question = t("Kanpur mein wheelchair aur scheme", "कानपुर में व्हीलचेयर और योजना");
  const hit = asked && match(question,hi,[],[]).find(x => x.to === "/equipment?item=K1");
  const target = useRef<HTMLHeadingElement>(null);
  return <section className="panel demo-guide">
    <span className="badge">{t("Fictional demo · No sign-in","काल्पनिक डेमो · लॉगिन नहीं")}</span>
    <h1>{t("Ask Avi", "अवि से पूछें")}</h1>
    <p>{t("Imagine you need a wheelchair for a campus visit in Kanpur. Ask Avi to find an example and a scheme to check.", "कानपुर में कॉलेज देखने के लिए व्हीलचेयर चाहिए। अवि से एक उदाहरण और योजना पूछें।")}</p>
    <p>{t("This example uses local search. No real booking, payment or provider contact.", "यह खोज यहीं होती है। कोई वास्तविक बुकिंग, भुगतान या संपर्क नहीं होगा।")}</p>
    {!asked && <button className="primary" onClick={() => {
      ask(true);
      requestAnimationFrame(() => target.current?.focus());
    }}>{question}</button>}
    {asked && !hit && <h2 tabIndex={-1} ref={target} className="demo-focus">{t("Example unavailable. Try the equipment page.","उदाहरण उपलब्ध नहीं है। उपकरण पेज देखें।")}</h2>}
    {hit && <>
      <h2 tabIndex={-1} ref={target} className="demo-focus">{t("Fictional match", "काल्पनिक नतीजा")} · {hit.title}</h2>
      <p>{t("Try pickup and return, then explore ADIP for assistive devices.", "उपकरण लेने और लौटाने का अभ्यास करें, फिर ADIP योजना देखें।")}</p>
      <Link className="primary" to={hit.to + "&demo=1"}>{t("Choose demo dates","डेमो की तारीखें चुनें")}</Link>
    </>}
    <p><Link to="/equipment">{t("Exit to equipment","उपकरण पेज पर जाएँ")}</Link></p>
  </section>;
}

export function Support({ blocked }: { blocked: string[] }) {
  const { hi } = useLang();
  const location = useLocation();
  if (new URLSearchParams(location.search).get("demo") === "1") return <GuidedAvi />;
  return new URLSearchParams(location.search).get("agent") === "hynes" ? (
    <Hynes initialHi={hi} />
  ) : (
    <AviSupport blocked={blocked} />
  );
}
function AviSupport({ blocked }: { blocked: string[] }) {
  const app = useLang();
  const location = useLocation();
  const [request, increment] = useState(0);
  const [manual, override] = useState<boolean | null>(null);
  const [preferred, language] = useState(app.hi);
  const hi = manual ?? preferred;
  const [query, set] = useState(""),
    [sent, submit] = useState("");
  const t = (a: string, b: string) => (hi ? b : a);
  const [summary, updateSummary] = useState({ key: "", text: "" });
  const summaryKey = request + "-" + hi;
  const result = useRef<HTMLDivElement>(null);
  function find(value: string) {
    if (!value.trim()) return;
    submit(value.trim());
    increment((v) => v + 1);
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: "start" });
    });
  }
  const { imported } = useIndex(!!sent);
  const list = useMemo(
    () =>
      isGreeting(sent)
        ? [
            {
              title: t("Avi", "अवि"),
              why: greeting(hi),
              to: "/chat",
              demo: false,
            },
          ]
        : sent
          ? match(sent, hi, blocked, imported)
          : [],
    [sent, hi, blocked, imported],
  );
  const ids = useMemo(
    () => (sent && !isGreeting(sent) ? rank(sent) : []),
    [sent],
  );
  const cards = sent
    ? ids.some((x) => x === "identity" || x === "rail") ||
      /udid|railway|divyang|concession|rail card|रेल|रियायत|दिव्यांग|यूडीआईडी|यू डी आई डी/i.test(
        sent,
      )
    : new URLSearchParams(location.search).get("guide") === "cards";
  const answer = isGreeting(sent)
    ? greeting(hi)
    : cards
      ? cardSteps(hi)
          .filter(
            (_, i) =>
              !sent ||
              i ===
                (/rail|train|concession|रेल|ट्रेन|रियायत/i.test(sent) ||
                ids[0] === "rail"
                  ? 1
                  : 0),
          )
          .map((r) => r.slice(0, 2).join(". "))
          .join(" ")
      : sent
        ? [
            ...ids.map((id) => {
              const row = topics.find((r) => r[0] === id)!;
              return row[hi ? 3 : 2] + ". " + row[hi ? 5 : 4];
            }),
            ...list.map(
              (x) =>
                (x.demo ? t("Demo. ", "उदाहरण। ") : "") +
                x.title +
                ". " +
                x.why,
            ),
          ]
            .slice(0, 2)
            .join(" ") ||
          t(
            "No app match. You can use Search beyond Abiliti360 for a general web search.",
            "मिलान नहीं मिला। सामान्य सवाल के लिए ऐप से बाहर वेब पर खोजें।",
          )
        : "";
  return (
    <div className="support" lang={hi ? "hi" : "en"}>
      <div className="ai-banner">
        <div className="actions">
          <div className="ai-label">
            <Sparkles size={21} />
            <h1>AbilitiAI</h1>
          </div>
          <button className="secondary" onClick={() => override(!hi)}>
            {hi ? "English" : "हिन्दी"}
          </button>
        </div>
        <h2 className="ai-question">
          {t("What can we help you find?", "आप क्या खोजना चाहते हैं?")}
        </h2>
        <p>
          {t(
            "Ask in English, Hindi or Hinglish for a guide to funding, work, travel and daily support.",
            "पढ़ाई, नौकरी, यात्रा और रोज़मर्रा की सहायता के लिए हिन्दी, हिंग्लिश या अंग्रेज़ी में पूछें।",
          )}
        </p>
      </div>
      <Voice
        hi={hi}
        answer={sent && summary.key === summaryKey ? summary.text : answer}
        request={request}
        onLanguage={language}
        onQuery={(v) => {
          set(v);
          find(v);
        }}
      />
      <Link className="hyEntry" to="/ai?agent=hynes">
        <span>
          Hynes ·{" "}
          {t(
            "Explore jobs, skills, schemes, equipment and travel",
            "नौकरी, कौशल, योजना, उपकरण और यात्रा",
          )}
        </span>
        <ArrowUpRight aria-hidden />
      </Link>
      <form
        className="helpBox"
        onSubmit={(e) => {
          e.preventDefault();
          find(query);
        }}
      >
        <label>
          {t("What do you need?", "आपको क्या चाहिए?")}
          <textarea
            required
            maxLength={360}
            value={query}
            onChange={(e) => {
              set(e.target.value);
              submit("");
            }}
            placeholder={t(
              "Try “I need help with college fees”",
              "जैसे मुझे पढ़ाई के लिए आर्थिक मदद चाहिए",
            )}
          />
        </label>
        <div className="actions">
          <button className="primary" disabled={!query.trim()}>
            <Search size={18} />
            {t("Find matches", "खोजें")}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              set("");
              submit("");
            }}
          >
            {t("Clear", "हटाएँ")}
          </button>
        </div>
        <p className="ai-local">
          <LockKeyhole size={15} />
          {t(
            "App matches are calculated here. Leave out names, phone numbers and IDs.",
            "ऐप के मिलान यहीं होते हैं। नाम, फ़ोन या पहचान नंबर न लिखें।",
          )}
        </p>
      </form>
      <Link
        to="/ai?guide=cards"
        onClick={() => {
          set("");
          submit("");
        }}
      >
        {t("UDID and railway card help", "यूडीआईडी और रेलवे कार्ड सहायता")}
      </Link>
      <p>
        <Link to="/chat">
          {t(
            "Chat with Avi · follow-up questions",
            "अवि से चैट करें और अगला सवाल पूछें",
          )}
        </Link>
      </p>
      <h2 className="ai-try">{t("Try a question", "ये सवाल आज़माएँ")}</h2>
      <div className="actions">
        {(hi
          ? [
              "पढ़ाई के लिए आर्थिक मदद",
              "यूडीआईडी कार्ड कैसे बनवाएँ?",
              "कानपुर में व्हीलचेयर और योजना",
              "नौकरी और रोज़गार",
              "लखनऊ में छड़ी",
            ]
          : [
              "Help with college fees",
              "How do I get a UDID card?",
              "Kanpur mein wheelchair aur scheme",
              "Remote jobs",
              "Lucknow white cane",
            ]
        ).map((x) => (
          <button
            className="secondary"
            key={x}
            onClick={() => {
              set(x);
              find(x);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <div tabIndex={-1} ref={result}>
        <div role="status" className="sr-only">
          {sent
            ? t(
                ids.length + " guides, " + list.length + " related results",
                ids.length + " गाइड, " + list.length + " अन्य परिणाम",
              )
            : ""}
        </div>
        {ids.length > 0 && (
          <HostedPlan
            key={summaryKey}
            ids={ids}
            hi={hi}
            onAnswer={(text) => updateSummary({ key: summaryKey, text })}
          />
        )}
        {cards && <CardGuide hi={hi} />}
        {ids.length > 0 && <Plan ids={ids} hi={hi} />}
        {sent && (list.length > 0 || (!ids.length && !cards)) && (
          <h2>
            {sent
              ? list.length
                ? t("Related results", "अन्य परिणाम")
                : ids.length
                  ? ""
                  : t(
                      "No matches. Try a topic above.",
                      "मिलान नहीं मिला। ऊपर का विकल्प चुनें।",
                    )
              : ""}
          </h2>
        )}
        {list.map((x) => (
          <article key={x.title + x.to} className="helpBox">
            {x.demo && <strong>{t("Fictional demo", "काल्पनिक उदाहरण")}</strong>}
            <h3>
              <Link to={x.to}>
                {x.title} <ArrowUpRight size={18} />
              </Link>
            </h3>
            <p>{x.why}</p>
          </article>
        ))}
        {sent && !/@|(?:\p{N}[ \-]*){5,}/u.test(sent) && (
          <details className="webOption" key={request}>
            <summary>
              {t("Search beyond Abiliti360", "ऐप से बाहर वेब पर खोजें")}
            </summary>
            <p>
              {t(
                "Opening Google sends the following question to Google. Remove personal details first.",
                "Google खोलने पर नीचे का सवाल Google को भेजा जाएगा। पहले निजी जानकारी हटाएँ।",
              )}
            </p>
            <p dir="auto">{sent}</p>
            <a
              rel="noreferrer"
              href={
                "https://www.google.com/search?q=" + encodeURIComponent(sent)
              }
            >
              {t("Search this question on Google", "यह सवाल Google पर खोजें")} ↗
            </a>
          </details>
        )}
      </div>
    </div>
  );
}

import { useIndex } from "./opportunities/live";
import { PlatformStats } from "./platform";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ChartNoAxesColumnIncreasing,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import { names, useLang } from "./language";
import { resources, stages } from "./resources/catalog";
import { inFeed } from "./opportunities/data";
import { useMemberProfile } from "./account/useMemberProfile";
import { Save, guideUrl } from "./account/store";
import { useUpdates } from "./account/Updates";
import type { Outcome } from "./account/feed";
import "./discovery/local.css";
import "./discovery/discovery.css";
import "./matches.css";

function Impact() {
  const { t } = useLang();
  const { snapshot, busy, refresh, error } = useUpdates();
  const metrics: [Outcome, string, string, string, string][] = [
    [
      "given",
      "Assistance",
      "Help requests you fulfilled",
      "आपने मदद की",
      "volunteers",
    ],
    [
      "received",
      "Assistance",
      "Completed requests for help",
      "आपको मदद मिली",
      "assistance",
    ],
    [
      "lend",
      "Equipment",
      "Loans returned to you",
      "आपके उपकरण वापस मिले",
      "equipment",
    ],
    [
      "borrow",
      "Equipment",
      "Items you returned",
      "आपने उपकरण लौटाए",
      "equipment",
    ],
    [
      "care",
      "Care",
      "Tasks done on active boards",
      "सक्रिय बोर्ड पर पूरे काम",
      "caregivers",
    ],
    [
      "reply",
      "Community",
      "Your published replies",
      "आपके प्रकाशित जवाब",
      "community",
    ],
  ];
  return (
    <section className="localBox">
      {snapshot && <PlatformStats stamp={snapshot.time} />}
      <h2>{t("Your activity", "आपकी गतिविधि")}</h2>
      <p>
        {t(
          "Counts come from your current account records. Shared tasks include both people. Removed entries and closed care boards drop out. These are not lifetime totals.",
          "ये आँकड़े आपके मौजूदा खाते के हैं। साझा काम में दोनों लोगों के काम शामिल हैं। हटाए गए रिकॉर्ड और बंद बोर्ड शामिल नहीं हैं।",
        )}
      </p>
      {busy && <p role="status">{t("Checking records…", "रिकॉर्ड देख रहे हैं…")}</p>}
      {error && (
        <p role="alert">{t(error, "रिकॉर्ड उपलब्ध नहीं हैं। फिर से कोशिश करें।")}</p>
      )}
      {snapshot ? (
        <>
          <div className="metrics">
            {metrics.map(([key, service, en, hi, path]) => {
              const available = snapshot.available.includes(service);
              return (
                <Link to={"/" + path} key={key}>
                  <strong>
                    {available
                      ? snapshot.rows.filter((n) => n.outcome === key).length
                      : t("Unavailable", "उपलब्ध नहीं")}
                  </strong>
                  {t(en, hi)} <ArrowUpRight size={17} aria-hidden />
                </Link>
              );
            })}
          </div>
          <p>
            {t("Last checked", "पिछली जाँच")}{" "}
            {new Date(snapshot.time).toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}{" "}
            IST
          </p>
        </>
      ) : (
        !busy && (
          <Link className="primary" to="/account">
            {t("Sign in to see your activity", "गतिविधि देखने के लिए लॉग इन करें")}
          </Link>
        )
      )}
      {(snapshot || error) && (
        <button className="secondary" disabled={busy} onClick={refresh}>
          {t("Refresh", "फिर जाँचें")}
        </button>
      )}
    </section>
  );
}
const schemeNames: Record<string, string> = {
  pre: "प्री-मैट्रिक छात्रवृत्ति",
  post: "पोस्ट-मैट्रिक छात्रवृत्ति",
  top: "टॉप क्लास शिक्षा सहायता",
  skill: "पीएम-दक्ष कौशल प्रशिक्षण",
  pension: "उत्तर प्रदेश दिव्यांग पेंशन",
  adip: "एडिप सहायक उपकरण",
};
function Schemes() {
  const { t } = useLang();
  const [a, set] = useState<Record<string, string>>({});
  const pick = (
    key: string,
    label: string,
    options: string[] = [t("Yes", "हाँ"), t("No", "नहीं")],
  ) => (
    <label>
      {label}
      <select
        value={a[key] || ""}
        onChange={(e) => set({ ...a, [key]: e.target.value })}
      >
        <option value="">{t("Not sure / skip", "पता नहीं / छोड़ें")}</option>
        {options.map((o, i) => (
          <option key={o} value={i + 1}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
  const number = (key: string, label: string, max: number) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="numeric"
        min="0"
        max={max}
        step="1"
        value={a[key] || ""}
        onChange={(e) => set({ ...a, [key]: e.target.value })}
      />
    </label>
  );
  const results = resources
    .filter((r) => schemeNames[r.id])
    .map((r) => {
      const pass: string[] = [],
        miss: string[] = [],
        unknown: string[] = [];
      function test(key: string, ok: boolean, label: string) {
        const value = a[key];
        const invalid =
          !value ||
          Number(value) < 0 ||
          !Number.isInteger(Number(value)) ||
          Number(value) > (key === "age" ? 120 : 999999999);
        (invalid ? unknown : ok ? pass : miss).push(label);
      }
      const yes = (key: string, label: string) =>
        test(key, a[key] === "1", label);
      yes(
        "benchmark",
        t(
          "Certified disability of 40% or more",
          "प्रमाणित दिव्यांगता कम से कम 40%",
        ),
      );
      if (r.id !== "pension")
        yes("india", t("Indian citizen", "भारतीय नागरिक"));
      if (r.levels) {
        test(
          "study",
          r.levels.includes(stages[+a.study - 1]),
          t("Study level", "शिक्षा स्तर"),
        );
        test(
          "annual",
          +a.annual <= r.income!,
          t("Annual family income up to ₹", "वार्षिक पारिवारिक आय अधिकतम ₹") +
            r.income!.toLocaleString("en-IN"),
        );
        if (r.id === "top")
          yes("institute", t("Notified institution", "अधिसूचित संस्थान"));
      }
      if (r.id === "adip")
        test(
          "monthly",
          +a.monthly <= 30000,
          t("Monthly income up to ₹30,000", "मासिक आय अधिकतम ₹30,000"),
        );
      if (r.id === "skill") {
        test("age", +a.age >= 15 && +a.age <= 59, t("Age 15–59", "उम्र 15–59"));
        test(
          "training",
          a.training === "2",
          t(
            "No other central government skill course in the last two years",
            "पिछले दो वर्षों में केन्द्र सरकार का अन्य कौशल प्रशिक्षण नहीं लिया",
          ),
        );
      }
      if (r.id === "pension") {
        test(
          "up",
          ["1", "2"].includes(a.up),
          t("UP domicile", "उत्तर प्रदेश के मूल निवासी"),
        );
        test("age", +a.age >= 18, t("Age 18+", "उम्र 18+"));
        test(
          "pension",
          a.pension === "2",
          t("No other pension", "कोई अन्य पेंशन नहीं"),
        );
        if (["1", "2"].includes(a.up)) {
          const cap = a.up === "1" ? 46080 : 56460;
          test(
            "personal",
            +a.personal <= cap,
            t("Annual income up to ₹", "वार्षिक आय अधिकतम ₹") +
              cap.toLocaleString("en-IN"),
          );
        }
      }
      return { r, pass, miss, unknown };
    })
    .sort(
      (a, b) =>
        a.miss.length - b.miss.length || a.unknown.length - b.unknown.length,
    );
  return (
    <>
      <section className="localBox">
        <h2>{t("Check six schemes", "छह योजनाओं की जाँच करें")}</h2>
        <p>
          {t(
            "Optional answers stay in this page only. This is a preliminary check. Verify all rules and application dates with the official source.",
            "सभी सवाल वैकल्पिक हैं। उत्तर केवल इस पेज पर रहते हैं। यह शुरुआती जाँच है। अंतिम नियम और आवेदन की तारीख आधिकारिक स्रोत से जाँचें।",
          )}
        </p>
        <div className="matchFields">
          {pick(
            "benchmark",
            t(
              "Certified disability of at least 40%?",
              "क्या प्रमाणित दिव्यांगता कम से कम 40% है?",
            ),
          )}
          {pick("india", t("Indian citizen?", "भारतीय नागरिक हैं?"))}
          {number("age", t("Age in years", "उम्र (वर्ष)"), 120)}
          {pick("study", t("Study level", "शिक्षा स्तर"), [
            t(stages[0], "कक्षा 9–10"),
            t(stages[1], "कक्षा 11–12"),
            t(stages[2], "डिप्लोमा या डिग्री"),
            t(stages[3], "स्नातकोत्तर"),
            t("Not studying", "अभी पढ़ाई नहीं कर रहे"),
          ])}
          {number(
            "annual",
            t("Annual family income (₹)", "वार्षिक पारिवारिक आय (₹)"),
            999999999,
          )}
          {pick("up", t("Domicile", "मूल निवास"), [
            t("UP rural", "उत्तर प्रदेश ग्रामीण"),
            t("UP urban", "उत्तर प्रदेश शहरी"),
            t("Outside UP", "अन्य राज्य"),
          ])}
        </div>
        <details>
          <summary>
            {t(
              "Additional checks for specific schemes",
              "विशेष योजनाओं के लिए अन्य सवाल",
            )}
          </summary>
          <div className="matchFields">
            {pick(
              "institute",
              t(
                "At a Top Class notified institution?",
                "टॉप क्लास के अधिसूचित संस्थान में पढ़ते हैं?",
              ),
            )}
            {pick(
              "pension",
              t("Receiving another pension?", "अन्य पेंशन मिल रही है?"),
            )}
            {number(
              "personal",
              t(
                "Annual income for UP pension (₹)",
                "यूपी पेंशन के लिए वार्षिक आय (₹)",
              ),
              999999999,
            )}
            {number(
              "monthly",
              t("Monthly income for ADIP (₹)", "एडिप के लिए मासिक आय (₹)"),
              999999999,
            )}
            {pick(
              "training",
              t(
                "Other central government skill course in the past two years?",
                "पिछले दो वर्षों में केन्द्र सरकार का अन्य कौशल प्रशिक्षण लिया है?",
              ),
            )}
          </div>
        </details>
        <div className="matchActions">
          <a className="primary" href="#checks">
            {t("See results", "परिणाम देखें")} ↓
          </a>
          <button className="secondary" onClick={() => set({})}>
            {t("Clear answers", "उत्तर हटाएँ")}
          </button>
        </div>
      </section>
      <p id="checks" tabIndex={-1} role="status">
        {results.filter((r) => !r.miss.length && !r.unknown.length).length}{" "}
        {t("match all checked criteria", "जाँची गई सभी शर्तों से मेल")} ·{" "}
        {results.filter((r) => !r.miss.length && r.unknown.length > 0).length}{" "}
        {t("need more details", "में जानकारी बाकी है")}
      </p>
      {results.map(({ r, pass, miss, unknown }) => (
        <article className="localBox" key={r.id}>
          <strong className="badge">
            {miss.length
              ? t("Criteria to review", "शर्तें जाँचें")
              : unknown.length
                ? t("More details needed", "और जानकारी चाहिए")
                : t("Matches checked criteria", "जाँची गई शर्तों से मेल")}
          </strong>
          <h2>{t(r.title, schemeNames[r.id])}</h2>
          {[
            [t("Matches", "मेल"), pass],
            [t("Does not match", "मेल नहीं"), miss],
            [t("Still to check", "जाँच बाकी"), unknown],
          ].map(
            ([label, list]) =>
              list.length > 0 && (
                <p key={String(label)}>
                  <b>{label}</b> · {(list as string[]).join(" · ")}
                </p>
              ),
          )}
          {r.id === "adip" && (
            <p>
              {t(
                "Current intake is unconfirmed. Check previous aid restrictions with the agency.",
                "नए आवेदन की पुष्टि नहीं हुई है। पिछली सहायता की शर्त एजेंसी से जाँचें।",
              )}
            </p>
          )}
          <div className="matchActions">
            <Link to={guideUrl(r)}>
              {t("Documents and steps", "दस्तावेज़ और प्रक्रिया")} →
            </Link>
            <a href={r.sources[r.id === "pension" ? 1 : 0][1]}>
              {t("Official source", "आधिकारिक स्रोत")} ↗
            </a>
          </div>
        </article>
      ))}
    </>
  );
}
function Jobs() {
  const { channels } = useIndex();
  const { t } = useLang();
  const member = useMemberProfile(!!import.meta.env.VITE_COGNITO_POOL_ID);
  const profile = typeof member === "object" ? member.profile : null;
  const [skills, input] = useState(""),
    [area, place] = useState(""),
    [mode, filter] = useState("all"),
    [need, requirement] = useState("");
  const words = Array.from(
    new Set(
      skills
        .toLowerCase()
        .split(/[\s,]+/)
        .filter(Boolean),
    ),
  );
  const now = Date.now();
  const jobs = channels
    .filter(
      (c) =>
        (c.imported || c.deadline) &&
        inFeed(c, now) &&
        (!c.deadline || Date.parse(c.deadline) > now),
    )
    .map((c) => {
      const documented = c.title + " " + (c.imported ? "" : c.description);
      const hits = words.filter((w) =>
        w.length < 3
          ? documented
              .toLowerCase()
              .split(/[^a-z0-9+#]+/)
              .includes(w)
          : documented.toLowerCase().includes(w),
      );
      return { c, hits };
    })
    .filter(
      ({ c, hits }) =>
        (!words.length || hits.length) &&
        c.area.toLowerCase().includes(area.trim().toLowerCase()) &&
        (mode === "all" ||
          (mode === "remote"
            ? /\bremote\b/i.test(c.area)
            : mode === "reserved"
              ? c.reserved
              : c.kind === "Disability employment" || c.reserved)),
    )
    .sort((a, b) => b.hits.length - a.hits.length);
  return (
    <>
      <section className="localBox">
        <h2>{t("Match vacancies", "नौकरी का मिलान")}</h2>
        <p>
          {t(
            "Matches use keywords in titles or notice summaries and the listed location. Confirm openings, access and eligibility with the employer.",
            "मिलान पद के नाम, विज्ञापन के सार और स्थान से होता है। रिक्ति, सुविधाएँ और पात्रता नियोक्ता से जाँचें।",
          )}
        </p>
        {profile && (
          <button
            className="secondary"
            onClick={() => {
              input(profile.career);
              place(profile.city);
            }}
          >
            {t("Use profile career and city", "प्रोफ़ाइल से करियर और शहर भरें")}
          </button>
        )}
        <div className="matchFields">
          <label>
            {t("Skills or roles in English", "कौशल या पद अंग्रेज़ी में")}
            <input
              value={skills}
              maxLength={100}
              placeholder="Engineer, data"
              onChange={(e) => input(e.target.value)}
            />
          </label>
          <label>
            {t("Location in English", "स्थान अंग्रेज़ी में")}
            <input
              value={area}
              maxLength={60}
              placeholder="India"
              onChange={(e) => place(e.target.value)}
            />
          </label>
          <label>
            {t("Work or hiring preference", "काम या भर्ती की पसंद")}
            <select value={mode} onChange={(e) => filter(e.target.value)}>
              <option value="all">{t("All notices", "सभी विज्ञापन")}</option>
              <option value="remote">{t("Remote listed", "घर से काम")}</option>
              <option value="focus">
                {t(
                  "Disability-focused or reserved",
                  "दिव्यांगजन केंद्रित या आरक्षित",
                )}
              </option>
              <option value="reserved">
                {t("PwBD reservation stated", "दिव्यांगजन आरक्षण का उल्लेख")}
              </option>
            </select>
          </label>
          <label>
            {t("Support to ask about", "किस सुविधा के बारे में पूछना है?")}
            <select value={need} onChange={(e) => requirement(e.target.value)}>
              <option value="">
                {t("Choose if needed", "ज़रूरत के अनुसार चुनें")}
              </option>
              {[
                ["step-free access", "बिना सीढ़ियों का प्रवेश"],
                ["screen reader support", "स्क्रीन रीडर"],
                ["live captions", "लाइव कैप्शन"],
                ["a sign language interpreter", "सांकेतिक भाषा दुभाषिया"],
              ].map(([en, hi]) => (
                <option key={en} value={en}>
                  {t(en, hi)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {need && (
          <p>
            {t(
              "This support is unverified. Use this question with the employer",
              "इस सुविधा की पुष्टि नहीं हुई है। नियोक्ता से यह पूछें",
            )}
            <br />
            <strong lang="en">
              Can you provide {need} during recruitment and at work?
            </strong>
          </p>
        )}
        <button
          className="secondary"
          onClick={() => {
            input("");
            place("");
            filter("all");
            requirement("");
          }}
        >
          {t("Clear filters", "फ़िल्टर हटाएँ")}
        </button>
      </section>
      <p role="status">
        {jobs.length} {t("matching notices", "मिलते विज्ञापन")}
      </p>
      {!jobs.length && (
        <p>
          {t(
            "Try fewer keywords or remove the location filter.",
            "कम शब्द आज़माएँ या स्थान हटाएँ।",
          )}{" "}
          <Link to="/jobs">
            {t("All job resources", "नौकरी के सभी संसाधन")} →
          </Link>
        </p>
      )}
      {jobs.map(({ c, hits }) => (
        <article key={c.id} className="localBox">
          <strong className="badge">
            {c.reserved
              ? t(
                  "Reservation listed · confirm the category",
                  "आरक्षण का उल्लेख · श्रेणी जाँचें",
                )
              : c.provider === "Eyeway"
                ? t("Disability-focused notice", "दिव्यांगजन केंद्रित विज्ञापन")
                : t("General vacancy", "सामान्य रिक्ति")}
          </strong>
          <h2 lang="en">{c.title}</h2>
          <p lang="en">{c.area}</p>
          {!!hits.length && (
            <p>
              {t("Matched words", "मिलते शब्द")} · {hits.join(", ")}
            </p>
          )}
          <p>
            {c.deadline
              ? t("Deadline", "अंतिम तिथि") +
                " · " +
                new Date(c.deadline).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                }) +
                " IST"
              : t("Listing snapshot", "सूची की तारीख") + " · " + c.imported}
          </p>
          <div className="matchActions">
            <a href={c.sources[0][1]}>
              {t("Check original listing", "मूल विज्ञापन देखें")} ↗
            </a>
            <Save title={c.title} url={c.sources[0][1]} />
          </div>
        </article>
      ))}
    </>
  );
}
export default function Matches({ impact }: { impact: boolean }) {
  const { t } = useLang();
  const jobs = useLocation().search === "?jobs";
  const Icon = impact ? ChartNoAxesColumnIncreasing : Compass;
  return (
    <div className="local discover matches">
      <section className="localHero">
        <div>
          <Link to="/dashboard">
            {t("Dashboard", names.dashboard)} <ArrowUpRight size={16} />
          </Link>
          <h1>
            {impact
              ? t("My impact", names.impact)
              : t("Scheme & job finder", names.match)}
          </h1>
        </div>
        <div aria-hidden className="localGraphic">
          <Icon />
        </div>
      </section>
      {impact ? (
        <Impact />
      ) : (
        <>
          <div className="matchActions">
            <Link
              className={jobs ? "secondary" : "primary"}
              aria-current={!jobs ? "page" : undefined}
              to="/match"
            >
              {t("Schemes", "योजनाएँ")}
            </Link>
            <Link
              className={jobs ? "primary" : "secondary"}
              aria-current={jobs ? "page" : undefined}
              to="/match?jobs"
            >
              {t("Jobs", "नौकरियाँ")}
            </Link>
          </div>
          {jobs ? <Jobs /> : <Schemes />}
        </>
      )}
    </div>
  );
}

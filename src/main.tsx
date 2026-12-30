import { PracticeGate, PracticeSummary } from "./explore/Progress";
import { useCopy } from "./copy";
import { Language, useLang, names, desc } from "./language";
import { AccountProvider } from "./account/store";
import { UpdateProvider, useUpdates } from "./account/Updates";
import { Account, usePlan } from "./account/Account";
import "./hub/hub.css";
import "./support/support.css";
import { Discovery } from "./discovery/Discovery";
import { useLearning, type LearningStore } from "./learning/state";
import { LearningSummary, Roadmap } from "./learning/Roadmap";

import "./opportunities/opportunities.css";
import "./resources/directory.css";
import "./community/community.css";
import { useBoard } from "./community/model";
import { Dialog } from "./Dialog";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import "./equipment/market.css";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  Accessibility,
  LayoutDashboard,
  Bell,
  Mic,
  HandHeart,
  Sparkles,
  CircleCheck,
  Search,
} from "lucide-react";
import { groups, findItem } from "./modules";
import { useSettings } from "./settings";
import "./style.css";
import "./refresh.css";
import "./experience.css";
import "./studio.css";
import { Feedback, contact } from "./Feedback";
import "./home.css";
import Finder from "./Finder";

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Abiliti360 home">
      <img src="/favicon.svg?v=2" alt="" width="44" height="44" />
      Abiliti<b>360</b>
    </Link>
  );
}
function Cards({ ids }: { ids: string[] }) {
  const { t } = useLang();
  return (
    <div className="cards">
      {ids.map((id) => {
        const [, name, Icon, description] = findItem(id)!;
        return (
          <Link className="card" key={id} to={"/" + id}>
            <div className="flex items-center justify-between">
              <span className="tile">
                <Icon />
              </span>
              <ArrowUpRight size={21} />
            </div>
            <h3>{t(name, names[id])}</h3>
            <p>{t(description, desc[id] || names[id])}</p>
          </Link>
        );
      })}
    </div>
  );
}
function Landing({
  search,
  onMember,
}: {
  search: () => void;
  onMember: (value: boolean) => void;
}) {
  const { t } = useLang();
  useEffect(() => {
    const section = location.hash.slice(1);
    if (
      ["resources", "feedback", "about", "access", "contact"].includes(section)
    ) {
      const frame = requestAnimationFrame(() =>
        document.getElementById(section)?.scrollIntoView({ block: "start" }),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, []);
  const featured = [
    [
      "equipment",
      "Borrow equipment",
      "उपकरण उधार लें",
      "Find wheelchairs, walkers and daily aids near you.",
      "अपने पास व्हीलचेयर और वॉकर खोजें।",
    ],
    [
      "match",
      "Find schemes & jobs",
      "योजनाएँ और नौकरी खोजें",
      "Explore opportunities that match your needs.",
      "अपनी ज़रूरत से जुड़ी योजनाएँ और नौकरियाँ देखें।",
    ],
    [
      "assistance",
      "Request a scribe or travel help",
      "परीक्षा में लेखक या यात्रा में मदद लें",
      "Tell a volunteer when and where you need help. Check availability.",
      "बताएँ कि कब और कहाँ मदद चाहिए। उपलब्धता की पुष्टि करें।",
    ],
    [
      "academy",
      "Learn ISL & Braille",
      "सांकेतिक भाषा और ब्रेल",
      "Start with a sign or practise a letter.",
      "पहला संकेत सीखें या अक्षर का अभ्यास करें।",
    ],
    [
      "marketplace",
      "Equipment marketplace",
      "उपकरण बाज़ार",
      "Compare power chairs, smart glasses and supports.",
      "पावर व्हीलचेयर, चश्मे और सपोर्ट देखें।",
    ],
    [
      "community",
      "Ask the community",
      "समुदाय से पूछें",
      "Share a question or help someone with an answer.",
      "प्रश्न पूछें या जवाब देकर मदद करें।",
    ],
    ["games", "Play learning games", "खेलकर सीखें", "Match cards, build Braille letters or practise online safety.", "कार्ड मिलाएँ, ब्रेल अक्षर बनाएँ या ऑनलाइन सुरक्षा सीखें।"],
    ["opportunities", "Find events and training", "कार्यक्रम और प्रशिक्षण खोजें", "Check dates and open the organiser’s page to register.", "तारीख देखें और पंजीकरण के लिए आयोजक की वेबसाइट खोलें।"],
    ["travel", "Plan accessible travel", "सुलभ यात्रा की योजना बनाएँ", "Check railway concessions and station assistance.", "रेल यात्रा की रियायत और स्टेशन पर सहायता देखें।"],
  ];
  return (
    <main className="newHome" id="main" tabIndex={-1}>
      <section className="firstView">
        <div className="homeWidth welcomeGrid">
          <div>
            <span className="micro">
              <span className="spot" />
              {t(
                "Disability support across India",
                "भारत भर में दिव्यांगजनों के लिए सहायता",
              )}
            </span>
            <h1>
              {t("What would you like", "आज आप क्या")}
              <br />
              <em>{t("to do today?", "करना चाहेंगे?")}</em>
            </h1>
            <p>{t("Abiliti360 helps people with disabilities find equipment, get support and learn new skills.", "Abiliti360 पर दिव्यांगजन उपकरण खोज सकते हैं, मदद माँग सकते हैं और नए कौशल सीख सकते हैं।")}</p>
            <nav className="startPaths" aria-label={t("Start here","यहाँ से शुरू करें")}>
              {[
                ["equipment","Find equipment","उपकरण खोजें"],
                ["assistance","Request help","मदद माँगें"],
                ["opportunities","Jobs & events","नौकरी और कार्यक्रम"],
                ["games","Play & learn","खेलकर सीखें"],
              ].map(([id,en,hi]) => {
                const Icon = findItem(id)![2];
                return <Link key={id} to={"/"+id}><Icon size={22} aria-hidden />{t(en,hi)}</Link>;
              })}
            </nav>
            <div className="actions">
              <button className="primary" onClick={search}>
                <Search size={20} />
                {t("Search services", "सेवाएँ खोजें")}
              </button>
              <Link className="secondary" to="/ai">
                <Mic size={20} />
                {t("Ask by voice", "बोलकर पूछें")}
              </Link>
            </div>
            <Link className="primary home-dashboard" to="/dashboard">
              {t("Open dashboard", "डैशबोर्ड खोलें")}
              <ArrowRight size={17} />
            </Link>
          </div>
          <div className="campusFrame">
            <img
              src="/friends-campus.webp" fetchPriority="high"
              width="1080"
              height="720"
              alt={t(
                "Two students, one using a wheelchair, look at a phone together.",
                "दो विद्यार्थी मिलकर फ़ोन देख रहे हैं। एक व्हीलचेयर का उपयोग करता है।",
              )}
            />
          </div>
        </div>
      </section>
      <div className="homeWidth">
        <section id="resources" className="homeServices">
          <div className="homeRow">
            <h2>{t("Explore services", "सभी सेवाएँ देखें")}</h2>
            <Link className="homeText" to="/chat">
              <Sparkles size={18} />
              {t("Ask the support chatbot", "सहायता चैट में पूछें")}
            </Link>
          </div>
          <div className="mainServices">
            {featured.map(([id, en, hi, body, hBody]) => {
              const Icon = findItem(id)![2];
              return (
                <Link key={id} to={"/" + id}>
                  <span className="homeTile">
                    <Icon aria-hidden size={25} />
                  </span>
                  <div>
                    <h3>{t(en, hi)}</h3>
                    <p>{t(body, hBody)}</p>
                  </div>
                  <ArrowUpRight size={18} aria-hidden />
                </Link>
              );
            })}
          </div>
          <details>
            <summary>{t("More services", "अन्य सेवाएँ")}</summary>
            <div className="otherLinks">
              {[
                "jobs",
                "education",
                "scholarships",
                "schemes",
                "volunteers",
                "rights",
                "guides",
                "tools",
                "map",
                "events",
                "profile",
              ].map((id) => (
                <Link key={id} to={"/" + id}>
                  {t(findItem(id)![1], names[id])}
                </Link>
              ))}
            </div>
          </details>
        </section>
        <section className="homeJourneys" aria-labelledby="journeys-title">
          <div className="journeyIntro">
            <h2 id="journeys-title">{t("Behind every search is a real need.", "हर खोज के पीछे एक असली ज़रूरत है।")}</h2>
            <p>{t("These are example situations, not user testimonials. Choose the next step that fits your life.", "ये उदाहरण हैं, वास्तविक उपयोगकर्ताओं की गवाही नहीं। अपनी ज़रूरत के अनुसार अगला कदम चुनें।")}</p>
          </div>
          <div className="journeyGrid">
            {([
              ["equipment", "An accessible way to move", "आवागमन का सुलभ रास्ता", "A wheelchair or walking aid may make a college visit, appointment or daily outing easier. Explore borrowing, lending and suitable equipment.", "व्हीलचेयर या चलने में मदद करने वाला उपकरण कॉलेज, अपॉइंटमेंट या रोज़ के काम आसान बना सकता है। उपकरण और उधार के विकल्प देखें।", "Find equipment", "उपकरण खोजें"],
              ["assistance", "An exam, not another obstacle", "परीक्षा, कोई और बाधा नहीं", "Finding a scribe or planning support can take time. Start a request and check availability before your exam or journey.", "लेखक या यात्रा सहायता ढूँढने में समय लग सकता है। परीक्षा या यात्रा से पहले अनुरोध करें और उपलब्धता जाँचें।", "Plan assistance", "सहायता की योजना बनाएँ"],
              ["match", "A chance to learn and work", "पढ़ने और काम का अवसर", "Accessibility needs should not stop someone from discovering scholarships, learning resources and jobs. Find a starting point and check eligibility at the source.", "सुलभता की ज़रूरत छात्रवृत्ति, सीखने और नौकरी के अवसर ढूँढने में बाधा नहीं बननी चाहिए। अवसर खोजें और पात्रता मूल स्रोत पर जाँचें।", "Explore opportunities", "अवसर खोजें"],
            ] as const).map(([id, en, hi, body, hBody, action, hAction]) => {
              const Icon = findItem(id)![2];
              return <article key={id} className="journeyCard">
                <span className="homeTile" aria-hidden="true"><Icon size={26} /></span>
                <h3>{t(en, hi)}</h3>
                <p>{t(body, hBody)}</p>
                <Link className="homeText" to={"/" + id}>{t(action, hAction)} <ArrowRight size={18} aria-hidden /></Link>
              </article>;
            })}
          </div>
        </section>
        <section className="lifeFeature">
          <div>
            <span className="micro">
              <HandHeart />
              {t("Abiliti360 Second Life", "Abiliti360 सेकंड लाइफ़")}
            </span>
            <h2>
              {t("Give equipment a second life.", "उपकरण को दें एक नई शुरुआत।")}
            </h2>
            <p>
              {t(
                "If your family has equipment you no longer use, offer it for local pickup. After inspection and cleaning, suitable items can be borrowed for free.",
                "जो उपकरण अब आपके परिवार के काम नहीं आते, उन्हें पिकअप के लिए दें। जाँच और सफ़ाई के बाद उपयुक्त उपकरण मुफ़्त उधार मिल सकते हैं।",
              )}
            </p>
          </div>
          <div>
            <Link className="primary" to="/donate">
              {t("Donate equipment", "उपकरण दान करें")}
              <ArrowRight size={18} />
            </Link>
            <Link className="homeText" to="/equipment?source=second-life">
              {t("Find donated equipment", "दान किए गए उपकरण देखें")}
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
        <section className="about360" id="about">
          <div>
            <span className="micro">
              {t("About Abiliti360", "Abiliti360 के बारे में")}
            </span>
            <h2>
              {t(
                "One place to plan your next step.",
                "अगले कदम की तैयारी एक ही जगह।",
              )}
            </h2>
            <p>
              {t(
                "Start with a specific goal, like getting a UDID card, finding a scholarship or arranging help for a campus visit. Our guides connect you to official portals, while the community brings people together to share equipment and practical advice.",
                "यूडीआईडी कार्ड बनवाने, छात्रवृत्ति ढूँढने या कॉलेज जाने में मदद के लिए यहाँ शुरुआत करें। हमारी गाइड आधिकारिक पोर्टल तक पहुँचाती हैं और समुदाय में लोग उपकरण और उपयोगी सुझाव साझा करते हैं।",
              )}
            </p>
            <Link className="homeText" to="/guides">
              {t("Visit the resource library", "संसाधन पुस्तकालय देखें")}
              <ArrowRight size={17} />
            </Link>
          </div>
          <div id="access">
            {[
              [
                "settings",
                "Personalise your screen",
                "स्क्रीन अपनी पसंद से बदलें",
                "Adjust text size, contrast, spacing and motion.",
                "अक्षर, रंग, दूरी और गति बदलें।",
              ],
              [
                "tools",
                "Read or speak",
                "पढ़ें या बोलें",
                "Listen to text or show a large-print message.",
                "टेक्स्ट सुनें या बड़े अक्षरों में संदेश दिखाएँ।",
              ],
              [
                "ai?guide=cards",
                "Get card guidance",
                "कार्ड की जानकारी लें",
                "Explore UDID and railway concession applications.",
                "यूडीआईडी और रेल रियायत का आवेदन समझें।",
              ],
            ].map(([id, en, hi, b, h]) => (
              <Link to={"/" + id} key={id}>
                <CircleCheck size={22} />
                <div>
                  <h3>{t(en, hi)}</h3>
                  <p>{t(b, h)}</p>
                </div>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </div>
        </section>
        <Feedback onMember={onMember} />
      </div>
      <footer id="contact">
        <div className="homeWidth endGrid">
          <div>
            <Brand />
            <p>
              {t("Developed by", "डेवलपर")} <strong>Piyush Sahu</strong>
            </p>
            <a href={"mailto:" + contact}>{contact}</a>
          </div>
          <div>
            <strong>{t("Get involved", "हमसे जुड़ें")}</strong>
            <a href="#feedback">
              {t("Suggestions & reviews", "सुझाव और समीक्षा")}
            </a>
            <Link to="/volunteers">{t("Volunteer", "स्वयंसेवा")}</Link>
            <a href="https://github.com/Piyushsahu99/Abiliti360/issues">
              {t("Report an issue on GitHub ↗", "GitHub पर समस्या बताएँ ↗")}
            </a>
          </div>
          <div>
            <strong>{t("Privacy & safety", "गोपनीयता और सुरक्षा")}</strong>
            <p>
              {t(
                "Display preferences stay in this browser. Keep IDs and medical details private. Volunteer help is for planned tasks and depends on availability.",
                "स्क्रीन की पसंद इसी ब्राउज़र में रहती है। पहचान और स्वास्थ्य की जानकारी निजी रखें। स्वयंसेवक की सहायता नियोजित कामों और उपलब्धता पर निर्भर है।",
              )}
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
function Navigation({ id, close }: { id: string; close?: () => void }) {
  const { t } = useLang();
  return (
    <nav aria-label="Workspace">
      {groups.map(([name, entries]) => (
        <details
          key={name}
          open={name === "Home" || entries.some(([key]) => key === id)}
        >
          <summary>
            {t(name, names[name])}
            <ChevronDown size={16} />
          </summary>
          {entries.map(([key, title, Icon]) => (
            <Link
              onClick={close}
              onFocus={() => warmRoute(key)}
              onPointerEnter={() => warmRoute(key)}
              aria-current={key === id ? "page" : undefined}
              to={"/" + key}
              key={key}
            >
              <Icon size={19} />
              {t(title, names[key])}
            </Link>
          ))}
        </details>
      ))}
    </nav>
  );
}
function Dashboard({ learning }: { learning: LearningStore }) {
  const { t } = useLang();
  return (
    <>
      <Account page="dashboard" title="Dashboard" />
      <LearningSummary store={learning} />
      <PracticeGate>
        <PracticeSummary />
      </PracticeGate>
      <h2>{t("Quick links", "महत्वपूर्ण लिंक")}</h2>
      <p>{t("Explore equipment and upcoming services", "उपकरण और सेवाएँ देखें")}</p>
      <Cards
        ids={[
          "chat",
          "academy",
          "guides",
          "games",
          "equipment",
          "assistance",
          "jobs",
          "events",
        ]}
      />
    </>
  );
}
const loadExplore = () => import("./explore/Explore");
const Explore = lazy(loadExplore);
const Matches = lazy(() => import("./Matches"));
const AccessTools = lazy(() => import("./AccessTools"));
const Caregivers = lazy(() => import("./Caregivers"));
const Portal = lazy(() => import("./hub/Portal"));
const LocalDiscovery = lazy(() => import("./discovery/Local"));
const Network = lazy(() => import("./network/Network"));
const Exchange = lazy(() => import("./equipment/Exchange"));
const Rentals = lazy(() => import("./equipment/Rentals"));
const loadCommunity = () => import("./community/MemberBoard");
const MemberBoard = lazy(loadCommunity);
function warmRoute(key: string) {
  const load = ["games", "academy", "guides", "chat"].includes(key) ? loadExplore : key === "community" ? loadCommunity : key === "account" ? loadAccount : undefined;
  if (load) void load().catch(() => {});
}
function RouteLoading() {
  const { t } = useLang();
  return <div className="route-loading" role="status"><strong>{t("Opening your workspace…", "आपका पेज खुल रहा है…")}</strong><div aria-hidden="true"/><div aria-hidden="true"/></div>;
}
const Hub = lazy(() =>
  import("./hub/Hub").then((module) => ({ default: module.Hub })),
);
const Support = lazy(() =>
  import("./support/Support").then((module) => ({ default: module.Support })),
);
const Community = lazy(() =>
  import("./community/Community").then((module) => ({
    default: module.Community,
  })),
);
const Opportunities = lazy(() =>
  import("./opportunities/Opportunities").then((module) => ({
    default: module.Opportunities,
  })),
);
const Mentorship = lazy(() =>
  import("./learning/Mentorship").then((module) => ({
    default: module.Mentorship,
  })),
);
const Directory = lazy(() =>
  import("./resources/Directory").then((module) => ({
    default: module.Directory,
  })),
);
const Equipment = lazy(() =>
  import("./equipment/Equipment").then((module) => ({
    default: module.Equipment,
  })),
);
const loadAccount = () => import("./auth/PrivateAccount");
const warmAccount = () => {
  void loadAccount().catch(() => {});
};
if (["/account", "/staff"].includes(location.pathname)) warmAccount();
const PrivateAccount = lazy(loadAccount);

function NotificationBell() {
  const { t } = useLang();
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const total = usePlan(now).unread.length + useUpdates().count;
  return (
    <Link
      className="alert-link"
      aria-label={t(
        "View notifications, " + total + " unread",
        "सूचनाएँ देखें, " + total + " अपठित",
      )}
      to="/notifications"
    >
      <Bell size={20} />
      {total > 0 && <strong>{total > 99 ? "99+" : total}</strong>}
    </Link>
  );
}
function App() {
  const [homeMember, updateMember] = useState(false);
  const copy = useCopy();

  const { hi, t, toggle } = useLang();
  const desk = useBoard();
  const learning = useLearning();
  const { pathname } = useLocation(),
    id = pathname.slice(1),
    item = findItem(id),
    settings = useSettings();
  const [modal, show] = useState(""),
    close = () => show("");
  const previousPath = useRef(pathname);
  const privateRoute = id === "account" || id === "staff";
  const title = privateRoute
    ? id === "staff"
      ? "Staff access"
      : "Account"
    : id
      ? item?.[1] || "Page not found"
      : "Empowering every ability";
  useEffect(() => {
    document.title = title + " | Abiliti360";
    if (previousPath.current !== pathname) {
      document.getElementById("main")?.focus({ preventScroll: true });
      previousPath.current = pathname;
    }
    if (!location.hash) window.scrollTo(0, 0);
  }, [pathname, title]);
  return (
    <>
      <a className="skip" href="#main">
        {t("Skip to content", "मुख्य सामग्री पर जाएँ")}
      </a>
      <header>
        <div className="wrap">
          {id && (
            <button
              className="mobile"
              aria-label={t("Open navigation", "मेन्यू खोलें")}
              onClick={() => show("Menu")}
            >
              <Menu />
            </button>
          )}
          <Brand />
          {!id && (
            <nav aria-label="Main">
              <a href="#resources">{t("Resources", "संसाधन")}</a>
              <a href="#about">{t("About", "परिचय")}</a>
              <a href="#feedback">{t("Feedback", "प्रतिक्रिया")}</a>
            </nav>
          )}
          {id && !privateRoute && (
            <button
              className="find-open workspace-find"
              onClick={() => show("Search services")}
            >
              <Search size={19} />
              {t("Search services", "सेवाएँ खोजें")}
            </button>
          )}
          <Link
            to="/ai"
            className="voiceLink"
            aria-label={t("Voice assistant", "आवाज़ सहायक")}
            title={t("Voice assistant", "आवाज़ सहायक")}
          >
            <Mic size={20} />
          </Link>
          <button
            aria-label={hi ? "English interface" : "हिन्दी इंटरफ़ेस"}
            className="langSwitch"
            lang={hi ? "en" : "hi"}
            onClick={toggle}
          >
            {hi ? "English" : "हिन्दी"}
          </button>
          <button
            className="prefs"
            aria-label={t("Accessibility settings", "सुगम्यता सेटिंग्स")}
            onClick={() => show("Accessibility settings")}
          >
            <Accessibility size={21} />
            <span>{t("Accessibility", "सुगम्यता")}</span>
          </button>
          {!id && !homeMember && (
            <Link
              className="join-link"
              onFocus={warmAccount}
              onPointerEnter={warmAccount}
              to="/account?mode=register"
            >
              {t("Create account", "खाता बनाएँ")}
            </Link>
          )}
          {id && !privateRoute && <NotificationBell />}
          <Link
            className="primary account-entry"
            to="/dashboard"
          >
            <LayoutDashboard size={19} />
            {t("Dashboard", "डैशबोर्ड")}
          </Link>
        </div>
      </header>
      {!id ? (
        <Landing
          onMember={updateMember}
          search={() => show("Search services")}
        />
      ) : (
        <div className={privateRoute ? "shell auth-shell" : "shell"}>
          <aside>
            <Navigation id={id} />
          </aside>
          <main id="main" tabIndex={-1}>
            <RouteErrorBoundary key={pathname} hi={hi}>
              <Suspense
                fallback={<RouteLoading />}
              >
                {privateRoute ? (
                  <Suspense
                    fallback={
                      <p role="status">
                        {t("Loading account…", "खाता खुल रहा है…")}
                      </p>
                    }
                  >
                    <PrivateAccount key={id} staff={id === "staff"} />
                  </Suspense>
                ) : ["chat", "academy", "guides", "games"].includes(id) ? (
                  <Suspense
                    fallback={
                      <RouteLoading />
                    }
                  >
                    {id === "games" || id === "academy" ? (
                      <PracticeGate key={id}>
                        <Explore page={id} />
                      </PracticeGate>
                    ) : (
                      <Explore key={id} page={id} />
                    )}
                  </Suspense>
                ) : id === "match" || id === "impact" ? (
                  <Suspense
                    fallback={
                      <RouteLoading />
                    }
                  >
                    <Matches key={id} impact={id === "impact"} />
                  </Suspense>
                ) : id === "caregivers" ? (
                  <Suspense
                    fallback={
                      <p role="status">
                        {t("Loading shared tasks…", "साझा काम खुल रहे हैं…")}
                      </p>
                    }
                  >
                    <Caregivers />
                  </Suspense>
                ) : id === "dashboard" ? (
                  <Dashboard learning={learning} />
                ) : ["profile", "saved", "notifications"].includes(id) ? (
                  <>
                    <Account key={id} title={title} page={id} />
                  </>
                ) : ["opportunities", "organizations", "admin"].includes(id) ? (
                  import.meta.env.VITE_COGNITO_POOL_ID &&
                  id !== "opportunities" ? (
                    <Suspense
                      fallback={
                        <p role="status">
                          {t("Loading portal…", "पोर्टल खुल रहा है…")}
                        </p>
                      }
                    >
                      <Portal key={id} admin={id === "admin"} />
                    </Suspense>
                  ) : (
                    <Hub key={id} page={id} title={title} />
                  )
                ) : id === "ai" ? (
                  <Support blocked={desk.board.blocked} />
                ) : id === "events" || id === "map" ? (
                  import.meta.env.VITE_COGNITO_POOL_ID ? (
                    <Suspense
                      fallback={
                        <RouteLoading />
                      }
                    >
                      <LocalDiscovery key={id} map={id === "map"} />
                    </Suspense>
                  ) : (
                    <Discovery key={id} map={id === "map"} />
                  )
                ) : id === "learning" ? (
                  <Roadmap store={learning} />
                ) : id === "mentors" ? (
                  <Mentorship store={learning} />
                ) : id === "marketplace" || id === "donate" ? (
                  <Suspense
                    fallback={
                      <RouteLoading />
                    }
                  >
                    <Exchange key={id} donate={id === "donate"} />
                  </Suspense>
                ) : id === "equipment" ? (
                  import.meta.env.VITE_COGNITO_POOL_ID ? (
                    <Suspense
                      fallback={
                        <p role="status">
                          {t("Opening marketplace…", "बाज़ार खुल रहा है…")}
                        </p>
                      }
                    >
                      <Rentals />
                    </Suspense>
                  ) : (
                    <Equipment />
                  )
                ) : id === "community" &&
                  import.meta.env.VITE_COGNITO_POOL_ID ? (
                  <Suspense
                    fallback={
                      <p role="status">
                        {t("Opening community…", "कम्युनिटी खुल रही है…")}
                      </p>
                    }
                  >
                    <MemberBoard desk={desk} title={title} />
                  </Suspense>
                ) : (id === "volunteers" || id === "assistance") &&
                  import.meta.env.VITE_COGNITO_POOL_ID ? (
                  <Suspense
                    fallback={<p role="status">Opening support network…</p>}
                  >
                    <Network key={id} mode={id} />
                  </Suspense>
                ) : ["assistance", "community", "volunteers"].includes(id) ? (
                  <Community key={id} desk={desk} title={title} page={id} />
                ) : ["schemes", "scholarships", "rights", "travel"].includes(
                    id,
                  ) ? (
                  <Directory key={id} page={id} title={title} />
                ) : id === "education" || id === "jobs" ? (
                  <Opportunities
                    title={title}
                    education={id === "education"}
                    key={id}
                  />
                ) : id === "tools" ? (
                  <Suspense
                    fallback={
                      <p role="status">{t("Loading tools…", "टूल खुल रहे हैं…")}</p>
                    }
                  >
                    <AccessTools />
                  </Suspense>
                ) : id === "settings" ? (
                  <>
                    <h1>{title}</h1>
                    {settings}
                  </>
                ) : (
                  <>
                    <span className="badge">
                      {item ? copy("Planned") : "404"}
                    </span>
                    <h1>{title}</h1>
                    <p>
                      {item
                        ? item[3] + " This feature is not available yet."
                        : copy("We couldn’t find that page.")}
                    </p>
                    <Link className="secondary" to="/dashboard">
                      {copy("Back to dashboard")}
                    </Link>
                  </>
                )}
              </Suspense>
            </RouteErrorBoundary>
            {(id === "profile" || id === "dashboard") && (
              <p className="mt-6">
                <Link className="secondary" to="/account">
                  {t("Sign-in & account settings", "लॉगिन और खाता सेटिंग")}
                </Link>
              </p>
            )}
          </main>
        </div>
      )}
      {modal && (
        <Dialog
          title={t(
            modal,
            modal === "Menu"
              ? "मेन्यू"
              : modal === "Search services"
                ? "सेवाएँ खोजें"
                : "सुगम्यता सेटिंग्स",
          )}
          close={close}
        >
          {modal === "Menu" ? (
            <>
              <button
                className="find-open"
                onClick={() => show("Search services")}
              >
                <Search size={19} />
                {t("Search services", "सेवाएँ खोजें")}
              </button>
              <Navigation id={id} close={close} />
            </>
          ) : modal === "Search services" ? (
            <Finder close={close} />
          ) : (
            <>
              {settings}
              <Link className="secondary" to="/tools" onClick={close}>
                {t("Text reader and quick messages", "टेक्स्ट रीडर और त्वरित संदेश")}
              </Link>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <AccountProvider>
      <Language>
        <UpdateProvider>
          <App />
        </UpdateProvider>
      </Language>
    </AccountProvider>
  </BrowserRouter>,
);

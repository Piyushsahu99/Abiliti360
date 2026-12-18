import { PracticeGate, PracticeSummary } from "./explore/Progress";
import { useCopy } from "./copy";
import { Language, useLang, names, desc } from "./language";
import { AccountProvider } from "./account/store";
import { UpdateProvider, useUpdates } from "./account/Updates";
import { Account, usePlan } from "./account/Account";
import { Hub } from "./hub/Hub";
import { Support } from "./support/Support";
import { Discovery } from "./discovery/Discovery";
import { useLearning, type LearningStore } from "./learning/state";
import { LearningSummary, Roadmap } from "./learning/Roadmap";
import { Mentorship } from "./learning/Mentorship";
import { Opportunities } from "./opportunities/Opportunities";
import { Directory } from "./resources/Directory";
import { Community } from "./community/Community";
import { useBoard } from "./community/model";
import { Dialog } from "./Dialog";
import { Equipment } from "./equipment/Equipment";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  Accessibility,
  CircleUserRound,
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
function Landing({ search }: { search: () => void }) {
  const { t } = useLang();
  return (
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow">
              <span />
              {t(
                "Disability support across India",
                "भारत भर में दिव्यांगजनों के लिए सहायता",
              )}
            </div>
            <h1>
              {t("Find support.", "सहायता पाएँ।")}
              <br />
              <em>{t("Build your future.", "अपना भविष्य बनाएँ।")}</em>
            </h1>
            <p>
              {t(
                "Borrow equipment, find a volunteer nearby and explore inclusive jobs and scholarships in one place.",
                "उपकरण, स्वयंसेवक, नौकरी और छात्रवृत्ति एक ही जगह खोजें।",
              )}
            </p>
            <div className="actions">
              <Link className="primary" to="/dashboard">
                {t("Explore dashboard", "डैशबोर्ड खोलें")} <ArrowRight size={19} />
              </Link>
              <Link className="secondary" to="/match">
                <HandHeart size={19} />
                {t("Find schemes & jobs", "योजनाएँ और नौकरी खोजें")}
              </Link>
            </div>
          </div>
          <img
            src="/campus.webp"
            alt="Two students, one using a wheelchair, plan their route on campus."
          />
        </div>
      </section>
      <section className="wrap blockarea" id="resources">
        <div className="resource-bar">
          <h2>{t("What do you need today?", "आज आपको क्या चाहिए?")}</h2>
          <button className="find-open" onClick={search}>
            <Search size={19} />
            {t("Search services", "सेवाएँ खोजें")}
          </button>
        </div>
        <Cards
          ids={[
            "chat",
            "academy",
            "guides",
            "games",
            "equipment",
            "volunteers",
            "community",
            "education",
            "jobs",
            "schemes",
            "travel",
            "scholarships",
            "rights",
            "assistance",
          ]}
        />
      </section>
      <section className="wrap info" id="how">
        <div>
          <Sparkles />
          <h2>{t("Find a volunteer", "स्वयंसेवक खोजें")}</h2>
          <p>
            {t(
              "Choose a city, support category, date and time. Matching volunteers can accept. Coordinate in private and confirm when the task is complete.",
              "शहर, सहायता का प्रकार, तारीख और समय चुनें। स्वयंसेवक से निजी तौर पर बात करें और काम पूरा होने पर पुष्टि करें।",
            )}
          </p>
        </div>
        <div id="access">
          <CircleCheck />
          <h2>{t("Make it yours", "अपनी पसंद से बदलें")}</h2>
          <p>
            {t(
              "Navigate by keyboard, adjust text size, increase contrast or reduce motion. Your choices stay in this browser.",
              "कीबोर्ड का उपयोग करें, अक्षर बड़े करें या रंगों का अंतर बढ़ाएँ। आपकी पसंद इस ब्राउज़र में रहेगी।",
            )}
          </p>
          <Link to="/settings">
            {t("Adjust accessibility settings \u2192", "सुगम्यता सेटिंग्स बदलें →")}
          </Link>
          <p>
            <Link to="/tools">
              {t(
                "Try the text reader and quick messages \u2192",
                "टेक्स्ट रीडर और त्वरित संदेश →",
              )}
            </Link>
          </p>
        </div>
      </section>
      <footer>
        <div className="wrap">
          <Brand />
          <div>
            <strong>{t("Privacy", "गोपनीयता")}</strong>
            <p>
              {t(
                "Display preferences and demo activity stay in this browser.",
                "स्क्रीन की पसंद और डेमो की गतिविधि इसी ब्राउज़र में रहती है।",
              )}
            </p>
          </div>
          <div>
            <strong>{t("Safety", "सुरक्षा")}</strong>
            <p>
              {t(
                "Volunteer help is for planned tasks. Availability and identity are not guaranteed.",
                "स्वयंसेवा पहले से तय कामों के लिए है। उपलब्धता और पहचान की गारंटी नहीं है।",
              )}
            </p>
          </div>
          <a href="https://github.com/Piyushsahu99/Abiliti360/issues">
            {t("Contact via GitHub \u2197", "GitHub पर संपर्क करें ↗")}
          </a>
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
const Explore = lazy(() => import("./explore/Explore"));
const Matches = lazy(() => import("./Matches"));
const AccessTools = lazy(() => import("./AccessTools"));
const Caregivers = lazy(() => import("./Caregivers"));
const Portal = lazy(() => import("./hub/Portal"));
const LocalDiscovery = lazy(() => import("./discovery/Local"));
const Network = lazy(() => import("./network/Network"));
const Exchange = lazy(() => import("./equipment/Exchange"));
const Rentals = lazy(() => import("./equipment/Rentals"));
const MemberBoard = lazy(() => import("./community/MemberBoard"));
const PrivateAccount = lazy(() => import("./auth/PrivateAccount"));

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
      : "Private account"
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
              <Link to="/volunteers">{t("Volunteer", "स्वयंसेवा")}</Link>
              <Link to="/community">{t("Community", "समुदाय")}</Link>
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
          {!id && (
            <Link className="join-link" to="/account?mode=register">
              {t("Create account", "खाता बनाएँ")}
            </Link>
          )}
          {id && !privateRoute && <NotificationBell />}
          <Link
            className="primary account-entry"
            to={privateRoute ? "/dashboard" : "/account"}
          >
            <CircleUserRound size={19} />
            {privateRoute
              ? t("Dashboard", "डैशबोर्ड")
              : id
                ? t("Account", "खाता")
                : t("Sign in", "लॉग इन")}
          </Link>
        </div>
      </header>
      {!id ? (
        <Landing search={() => show("Search services")} />
      ) : (
        <div className={privateRoute ? "shell auth-shell" : "shell"}>
          <aside>
            <Navigation id={id} />
          </aside>
          <main id="main" tabIndex={-1}>
            {privateRoute ? (
              <Suspense fallback={<p role="status">Loading account…</p>}>
                <PrivateAccount key={id} staff={id === "staff"} />
              </Suspense>
            ) : ["chat", "academy", "guides", "games"].includes(id) ? (
              <Suspense
                fallback={<p role="status">{t("Loading…", "लोड हो रहा है…")}</p>}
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
                fallback={<p role="status">{t("Loading…", "लोड हो रहा है…")}</p>}
              >
                <Matches key={id} impact={id === "impact"} />
              </Suspense>
            ) : id === "caregivers" ? (
              <Suspense fallback={<p role="status">Loading shared tasks…</p>}>
                <Caregivers />
              </Suspense>
            ) : id === "dashboard" ? (
              <Dashboard learning={learning} />
            ) : ["profile", "saved", "notifications"].includes(id) ? (
              <>
                <Account key={id} title={title} page={id} />
              </>
            ) : ["opportunities", "organizations", "admin"].includes(id) ? (
              import.meta.env.VITE_COGNITO_POOL_ID && id !== "opportunities" ? (
                <Suspense fallback={<p>Loading portal…</p>}>
                  <Portal key={id} admin={id === "admin"} />
                </Suspense>
              ) : (
                <Hub key={id} page={id} title={title} />
              )
            ) : id === "ai" ? (
              <Support blocked={desk.board.blocked} />
            ) : id === "events" || id === "map" ? (
              import.meta.env.VITE_COGNITO_POOL_ID ? (
                <Suspense fallback={<p>Loading…</p>}>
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
              <Suspense fallback={<p role="status">Loading…</p>}>
                <Exchange key={id} donate={id === "donate"} />
              </Suspense>
            ) : id === "equipment" ? (
              import.meta.env.VITE_COGNITO_POOL_ID ? (
                <Suspense fallback={<p role="status">Opening marketplace…</p>}>
                  <Rentals />
                </Suspense>
              ) : (
                <Equipment />
              )
            ) : id === "community" && import.meta.env.VITE_COGNITO_POOL_ID ? (
              <Suspense fallback={<p role="status">Opening community…</p>}>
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
            ) : ["schemes", "scholarships", "rights", "travel"].includes(id) ? (
              <Directory key={id} page={id} title={title} />
            ) : id === "education" || id === "jobs" ? (
              <Opportunities
                title={title}
                education={id === "education"}
                key={id}
              />
            ) : id === "tools" ? (
              <Suspense fallback={<p role="status">Loading tools…</p>}>
                <AccessTools />
              </Suspense>
            ) : id === "settings" ? (
              <>
                <h1>{title}</h1>
                {settings}
              </>
            ) : (
              <>
                <span className="badge">{item ? copy("Planned") : "404"}</span>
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
            {(id === "profile" || id === "dashboard") && (
              <p className="mt-6">
                <Link className="secondary" to="/account">
                  {copy("Private account")}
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

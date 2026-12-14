import { AccountProvider } from "./account/store";
import { Account } from "./account/Account";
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
  Sparkles,
  CircleCheck,
} from "lucide-react";
import { groups, findItem } from "./modules";
import { useSettings } from "./settings";
import "./style.css";
import "./refresh.css";

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Abiliti360 home">
      <img src="/favicon.svg?v=2" alt="" width="44" height="44" />
      Abiliti<b>360</b>
    </Link>
  );
}
function Cards({ ids }: { ids: string[] }) {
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
            <h3>{name}</h3>
            <p>{description}</p>
          </Link>
        );
      })}
    </div>
  );
}
function Landing() {
  return (
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow">
              <span />
              Empowering every ability
            </div>
            <h1>
              Find support.
              <br />
              <em>Build your future.</em>
            </h1>
            <p>
              Explore assistive equipment, inclusive opportunities and community
              support for people with disabilities across India.
            </p>
            <div className="actions">
              <Link className="primary" to="/dashboard">
                Explore dashboard <ArrowRight size={19} />
              </Link>
              <Link className="secondary" to="/account?mode=register">
                Create account
              </Link>
            </div>
          </div>
          <img
            src="/park.svg"
            alt="Two friends chatting in a city park, one using a wheelchair and the other carrying a backpack."
          />
        </div>
      </section>
      <section className="wrap blockarea" id="resources">
        <h2>What do you need today?</h2>
        <p>
          Find equipment, community support, colleges, jobs and official
          resources.
        </p>
        <Cards
          ids={[
            "equipment",
            "community",
            "education",
            "jobs",
            "schemes",
            "travel",
            "scholarships",
            "rights",
          ]}
        />
      </section>
      <section className="wrap info" id="how">
        <div>
          <Sparkles />
          <h2>How matching will work</h2>
          <p>
            The Intelligent Support Engine is planned. For example, if you need
            a wheelchair for a college visit, it will compare your dates and
            area with lenders, volunteers and transport options. You’ll confirm
            availability directly with providers.
          </p>
        </div>
        <div id="access">
          <CircleCheck />
          <h2>Make it yours</h2>
          <p>
            Navigate by keyboard, adjust text size, increase contrast or reduce
            motion. Your choices stay in this browser.
          </p>
          <Link to="/settings">Adjust accessibility settings →</Link>
        </div>
      </section>
      <footer>
        <div className="wrap">
          <Brand />
          <div>
            <strong>Privacy</strong>
            <p>Display preferences and demo activity stay in this browser.</p>
          </div>
          <div>
            <strong>Safety</strong>
            <p>
              This demo cannot arrange assistance. Confirm availability and
              suitability before use.
            </p>
          </div>
          <a href="https://github.com/Piyushsahu99/Abiliti360/issues">
            Contact via GitHub ↗
          </a>
        </div>
      </footer>
    </main>
  );
}
function Navigation({ id, close }: { id: string; close?: () => void }) {
  return (
    <nav aria-label="Workspace">
      {groups.map(([name, entries]) => (
        <details
          key={name}
          open={name === "Home" || entries.some(([key]) => key === id)}
        >
          <summary>
            {name}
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
              {title}
            </Link>
          ))}
        </details>
      ))}
    </nav>
  );
}
function Dashboard({ learning }: { learning: LearningStore }) {
  return (
    <>
      <Account page="dashboard" title="Dashboard" />
      <LearningSummary store={learning} />
      <h2>Quick links</h2>
      <p>Explore equipment and upcoming services</p>
      <Cards ids={["equipment", "assistance", "jobs", "events"]} />
    </>
  );
}
const Rentals = lazy(() => import("./equipment/Rentals"));
const MemberBoard = lazy(() => import("./community/MemberBoard"));
const PrivateAccount = lazy(() => import("./auth/PrivateAccount"));

function App() {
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
        Skip to content
      </a>
      <header>
        <div className="wrap">
          {id && (
            <button
              className="mobile"
              aria-label="Open navigation"
              onClick={() => show("Menu")}
            >
              <Menu />
            </button>
          )}
          <Brand />
          {!id && (
            <nav aria-label="Main">
              <a href="#resources">Resources</a>
              <a href="#how">How it works</a>
              <a href="#access">Our approach</a>
            </nav>
          )}
          <button
            className="prefs"
            aria-label="Accessibility settings"
            onClick={() => show("Accessibility settings")}
          >
            <Accessibility size={21} />
            <span>Accessibility</span>
          </button>
          <Link
            className="primary account-entry"
            to={privateRoute ? "/dashboard" : "/account"}
          >
            <CircleUserRound size={19} />
            {privateRoute ? "Dashboard" : id ? "Account" : "Sign in"}
          </Link>
        </div>
      </header>
      {!id ? (
        <Landing />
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
            ) : id === "dashboard" ? (
              <Dashboard learning={learning} />
            ) : ["profile", "saved", "notifications"].includes(id) ? (
              <Account key={id} title={title} page={id} />
            ) : ["opportunities", "organizations", "admin"].includes(id) ? (
              <Hub key={id} page={id} title={title} />
            ) : id === "ai" ? (
              <Support blocked={desk.board.blocked} />
            ) : id === "events" || id === "map" ? (
              <Discovery key={id} map={id === "map"} />
            ) : id === "learning" ? (
              <Roadmap store={learning} />
            ) : id === "mentors" ? (
              <Mentorship store={learning} />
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
            ) : id === "settings" ? (
              <>
                <h1>{title}</h1>
                {settings}
              </>
            ) : (
              <>
                <span className="badge">{item ? "Planned" : "404"}</span>
                <h1>{title}</h1>
                <p>
                  {item
                    ? item[3] + " This feature is not available yet."
                    : "We couldn’t find that page."}
                </p>
                <Link className="secondary" to="/dashboard">
                  Back to dashboard
                </Link>
              </>
            )}
            {(id === "profile" || id === "dashboard") && (
              <p className="mt-6">
                <Link className="secondary" to="/account">
                  Private account
                </Link>
              </p>
            )}
          </main>
        </div>
      )}
      {modal && (
        <Dialog title={modal} close={close}>
          {modal === "Menu" ? <Navigation id={id} close={close} /> : settings}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <AccountProvider>
      <App />
    </AccountProvider>
  </BrowserRouter>,
);

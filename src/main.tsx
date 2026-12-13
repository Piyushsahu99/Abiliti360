import { Help, Tools } from "./services/Help";
import { Accounts } from "./services/Accounts";
import { Explore } from "./services/Explore";
import { useLearning, type LearningStore } from "./learning/state";
import { LearningSummary, Roadmap } from "./learning/Roadmap";
import { Mentorship } from "./learning/Mentorship";
import { Opportunities } from "./opportunities/Opportunities";
import { Directory } from "./resources/Directory";
import { Community } from "./community/Community";
import { useBoard } from "./community/model";
import { Dialog } from "./Dialog";
import { Equipment } from "./equipment/Equipment";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  Accessibility,
  Compass,
  Sparkles,
  CircleCheck,
  HeartHandshake,
} from "lucide-react";
import { groups, findItem } from "./modules";
import { useSettings } from "./settings";
import "./style.css";

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Abiliti360 home">
      <span>
        <HeartHandshake size={27} />
      </span>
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
              <a className="secondary" href="#resources">
                <Compass size={20} />
                Browse resources
              </a>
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
            "events",
            "map",
            "ai",
            "tools",
          ]}
        />
      </section>
      <section className="wrap info" id="how">
        <div>
          <Sparkles />
          <h2>Find a guide in two languages</h2>
          <p>
            Try “wheelchair” or “छात्रवृत्ति” to find reviewed guides. Check
            details with the linked authority before applying.
          </p>
          <Link to="/ai">Try AbilitiAI →</Link>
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
            <p>
              Preferences stay in this browser. Optional test accounts use a
              local database.
            </p>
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
      <span className="badge">Demo dashboard · Sample data</span>
      <h1>Welcome, Asha!</h1>
      <p>Explore a sample week. No real bookings are made.</p>
      <section className="panel">
        <h2>Coming up</h2>
        {[
          ["Mon", "10:00 am", "Career mentoring session"],
          ["Wed", "2:30 pm", "Campus accessibility tour"],
        ].map(([day, time, title]) => (
          <div className="event" key={day}>
            <strong>{day}</strong>
            <span>{time}</span>
            {title}
          </div>
        ))}
      </section>
      <LearningSummary store={learning} />
      <h2>Suggested for you</h2>
      <p>Explore equipment and upcoming services</p>
      <Cards ids={["equipment", "assistance", "jobs", "events"]} />
    </>
  );
}
function App() {
  const desk = useBoard();
  const learning = useLearning();
  const { pathname, hash } = useLocation(),
    id = pathname.slice(1),
    item = findItem(id),
    settings = useSettings();
  const [modal, show] = useState(""),
    close = () => show("");
  const title = id ? item?.[1] || "Page not found" : "Empowering every ability";
  useEffect(() => {
    document.title = title + " | Abiliti360";
    document.getElementById("main")?.focus({ preventScroll: true });
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, title]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <div className="wrap">
          <button
            className={id ? "mobile" : "mobile landing-menu"}
            aria-label="Open navigation"
            onClick={() => show("Menu")}
          >
            <Menu />
          </button>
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
            onClick={() => {
              if (id === "settings")
                document
                  .querySelector<HTMLSelectElement>("#main .settings select")
                  ?.focus();
              else show("Accessibility settings");
            }}
          >
            <Accessibility size={21} />
            <span>Accessibility</span>
          </button>
          {!id && (
            <Link className="primary" to="/dashboard">
              Get started <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </header>
      {!id ? (
        <Landing />
      ) : (
        <div className="shell">
          <aside>
            <Navigation id={id} />
          </aside>
          <main id="main" tabIndex={-1}>
            {id === "dashboard" ? (
              <Dashboard learning={learning} />
            ) : id === "learning" ? (
              <Roadmap store={learning} />
            ) : id === "mentors" ? (
              <Mentorship store={learning} />
            ) : id === "equipment" ? (
              <Equipment />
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
            ) : ["events", "map", "saved", "notifications"].includes(id) ? (
              <Explore key={id} id={id} title={title} />
            ) : ["profile", "caregivers", "organizations", "admin"].includes(
                id,
              ) ? (
              <Accounts key={id} title={title} id={id} />
            ) : id === "ai" ? (
              <Help />
            ) : id === "tools" ? (
              <Tools />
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
          </main>
        </div>
      )}
      {modal && (
        <Dialog title={modal} close={close}>
          {modal === "Menu" ? (
            id ? (
              <Navigation id={id} close={close} />
            ) : (
              <nav aria-label="Main" className="landing-links">
                {[
                  ["resources", "Resources"],
                  ["how", "How it works"],
                  ["access", "Our approach"],
                ].map(([anchor, label]) => (
                  <Link
                    key={anchor}
                    to={"#" + anchor}
                    onClick={() => {
                      close();
                      requestAnimationFrame(() => {
                        const node = document.getElementById(anchor);
                        if (node) {
                          node.tabIndex = -1;
                          node.focus();
                        }
                      });
                    }}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            )
          ) : (
            settings
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);

import { useMemo, useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseBusiness,
  BookOpen,
  Landmark,
  Accessibility,
  TrainFront,
  Compass,
} from "lucide-react";
import { paths } from "../learning/catalog";
import { categories } from "../equipment/rentals";
import { useIndex } from "../opportunities/live";
import { Voice } from "../support/Voice";
import { Plan } from "../support/Plan";
import { HostedPlan } from "../support/HostedPlan";
import { rank } from "../support/guide";
import { agents, routeGoal, terms, score, type Agent } from "./agents";
import { Ergo } from "./Ergo";
import { PracticeRoom } from "./PracticeRoom";
import "./hynes.css";

const icons = [
  BriefcaseBusiness,
  BookOpen,
  Landmark,
  Accessibility,
  TrainFront,
];
function Tutor({ hi, query }: { hi: boolean; query: string }) {
  const focus = [
    "Excel, data, spreadsheets",
    "HTML, CSS, web development",
    "Screen readers, keyboard testing",
    "Events, planning, teamwork",
  ];
  const patterns = [
    /excel|data|analyst|डेटा/i,
    /css|html|developer|वेब/i,
    /screen reader|accessibility|testing|स्क्रीन रीडर/i,
    /events?|project|coordinat|आयोजन/i,
  ];
  const auto = patterns.findIndex((pattern) => pattern.test(query));
  const [track, choose] = useState(auto < 0 ? 2 : auto),
    [step, next] = useState(0),
    [answer, pick] = useState(-1);
  const lesson = paths[track].lessons[step];
  return (
    <div className="hyPractice">
      <label>
        {hi ? "अभ्यास की भूमिका (अंग्रेज़ी)" : "Practice role"}
        <select
          value={track}
          onChange={(e) => {
            choose(+e.target.value);
            next(0);
            pick(-1);
          }}
        >
          {paths.map((p, i) => (
            <option key={p.name} value={i}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <p lang="en">
        <strong>{focus[track]}</strong> · Portfolio project:{" "}
        {paths[track].project}
      </p>
      <p lang="en">{paths[track].brief}</p>
      <Link to="/academy?topic=braille">
        {hi
          ? "ब्रेल और सांकेतिक भाषा सीखें"
          : "Practise Braille and Indian Sign Language"}
      </Link>
      <fieldset lang="en">
        <legend>
          {step + 1} / {paths[track].lessons.length} · {lesson.question}
        </legend>
        {lesson.choices.map((c, i) => (
          <button
            type="button"
            className="secondary"
            key={i}
            aria-pressed={answer === i}
            onClick={() => pick(i)}
          >
            {c}
          </button>
        ))}
      </fieldset>
      <p role="status" lang="en">
        {answer >= 0 &&
          (answer === lesson.correct
            ? "Correct. " + lesson.why
            : "Try again. " + lesson.action)}
      </p>
      <button
        className="primary"
        disabled={answer !== lesson.correct}
        onClick={() => {
          next((step + 1) % paths[track].lessons.length);
          pick(-1);
        }}
      >
        {step === paths[track].lessons.length - 1
          ? hi
            ? "दोहराएँ"
            : "Repeat practice"
          : hi
            ? "अगला प्रश्न"
            : "Next practice question"}
      </button>
    </div>
  );
}
function Results({
  agent,
  query,
  hi,
}: {
  agent: Agent;
  query: string;
  hi: boolean;
}) {
  const jobs = agent.id === "career",
    benefits = agent.id === "benefits";
  const index = useIndex(jobs || benefits),
    words = terms(query);
  const items = jobs
    ? index.imported.map((x) => ({
        title: x.title + " · " + x.area,
        url: x.sources[0][1],
        date: x.imported,
      }))
    : (index.directory?.items || []).map((x) => ({
        ...x,
        date: index.directory?.date,
      }));
  const hits = items
    .map((x) => ({ ...x, n: score(x.title, words) }))
    .filter((x) => !words.length || x.n)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  const [need, select] = useState(
    words.find((w) =>
      Object.values(categories).some((c) => c.toLowerCase().includes(w)),
    ) || "",
  );
  if (agent.id === "skills") return <Tutor hi={hi} query={query} />;
  if (agent.id === "mobility")
    return (
      <div className="hyPractice">
        <label>
          {hi ? "उपकरण खोजें (अंग्रेज़ी)" : "Filter equipment types"}
          <input
            type="search"
            value={need}
            onChange={(e) => select(e.target.value)}
          />
        </label>
        <ul>
          {Object.entries(categories)
            .filter(([, name]) =>
              name.toLowerCase().includes(need.toLowerCase().trim()),
            )
            .slice(0, 5)
            .map(([key, name]) => (
              <li key={key}>
                {name} ·{" "}
                <Link to={"/donate?type=" + key}>
                  {hi ? "दान करें" : "Donate"}
                </Link>
              </li>
            ))}
        </ul>
        <Link to="/equipment">
          {hi ? "उधार के लिए उपलब्धता" : "Check member listings"}
        </Link>
      </div>
    );
  if (agent.id === "travel")
    return (
      <div className="hyPractice">
        <h3>{hi ? "स्टेशन के लिए सवाल" : "Questions for the station"}</h3>
        {[
          ["Where is the step-free entrance?", "बिना सीढ़ियों वाला प्रवेश कहाँ है?"],
          ["Where do I meet assistance staff?", "सहायता कर्मचारी कहाँ मिलेंगे?"],
          [
            "Is support confirmed at my destination?",
            "गंतव्य पर सहायता की पुष्टि हुई है?",
          ],
        ].map((pair) => (
          <label key={pair[0]}>
            <input type="checkbox" /> {pair[hi ? 1 : 0]}
          </label>
        ))}
        <Link to="/ai?guide=cards">
          {hi ? "रेलवे कार्ड सहायता" : "Railway card help"}
        </Link>
      </div>
    );
  return (
    <div className="hyPractice">
      {jobs && (
        <details>
          <summary>
            {hi
              ? "इंटरव्यू के लिए सहायता अनुरोध"
              : "Draft an interview access request"}
          </summary>
          <p>
            {hi
              ? "नमस्ते, क्या आप इंटरव्यू का प्रारूप और अवधि पहले बता सकते हैं? मुझे [ज़रूरी सुविधा] की आवश्यकता है। कृपया उपलब्धता या वैकल्पिक व्यवस्था की पुष्टि करें। धन्यवाद।"
              : "Hello, could you share the interview format and duration in advance? I would like to request [access arrangement]. Please confirm whether this is available or suggest an alternative. Thank you."}
          </p>
        </details>
      )}
      <h3>
        {jobs
          ? hi
            ? "नियोक्ता की सूचनाएँ"
            : "Employer listings"
          : hi
            ? "सरकारी निर्देशिका"
            : "DEPwD programmes"}
      </h3>
      <p role="status">
        {index.loading
          ? hi
            ? "सूची देख रहे हैं…"
            : "Checking listings…"
          : hits.length
            ? hi
              ? "मूल सूचना में तारीख और शर्तें जाँचें।"
              : "Check dates and terms at the source."
            : hi
              ? "कोई ताज़ा मिलान नहीं। नीचे गाइड देखें।"
              : "No recent match. Use the guide below."}
      </p>
      {hits.map((x) => (
        <p key={x.url}>
          <a href={x.url} referrerPolicy="no-referrer">
            {x.title} ↗
          </a>{" "}
          · {x.date}
        </p>
      ))}
    </div>
  );
}

export default function Hynes({ initialHi }: { initialHi: boolean }) {
  const [hi, language] = useState(initialHi),
    i = hi ? 1 : 0,
    t = (a: string, b: string) => (hi ? b : a);
  const [q, type] = useState(""),
    [query, submit] = useState(""),
    [selected, select] = useState<Agent>(),
    [request, run] = useState(0),
    [summary, show] = useState("");
  const result = useRef<HTMLHeadingElement>(null);
  const hints = useMemo(() => rank(query), [query]);
  const matches = routeGoal(query, hints),
    agent = selected || matches[0];

  const ids = agent
    ? [...agent.topics]
        .sort((a, b) => Number(hints.includes(b)) - Number(hints.includes(a)))
        .slice(0, 2)
    : [];
  const answer = agent ? agent.name[i] + ". " + agent.action[i] : "";
  function start(text: string, a?: Agent) {
    if (!text.trim()) return;
    submit(text.trim());
    type(text);
    select(a);
    show("");
    run((x) => x + 1);
  }
  useEffect(() => {
    if (request) result.current?.focus();
  }, [request]);
  return (
    <div className="support hynes" lang={hi ? "hi" : "en"}>
      <div className="hyHero">
        <div className="actions">
          <Link to="/ai">← AbilitiAI</Link>
          <button
            className="secondary"
            onClick={() => {
              language(!hi);
              show("");
            }}
          >
            {hi ? "English" : "हिन्दी"}
          </button>
        </div>
        <h1>
          <Compass aria-hidden /> Hynes
        </h1>
        <p>
          {t(
            "Pick a goal or tell me what you want to do. I’ll find a starting point and a task you can try.",
            "अपना लक्ष्य चुनें या बोलकर बताएँ। मैं आपको शुरुआत और अभ्यास का तरीका बताऊँगा।",
          )}
        </p>
      </div>
      <Voice
        hi={hi}
        answer={summary || answer}
        request={request}
        onLanguage={(v) => {
          language(v);
          show("");
        }}
        onQuery={(v) => start(v)}
      />
      <PracticeRoom hi={hi} />
      <form
        className="helpBox"
        onSubmit={(e) => {
          e.preventDefault();
          start(q);
        }}
      >
        <label>
          {t("Your goal", "आपका लक्ष्य")}
          <input
            required
            maxLength={260}
            autoComplete="off"
            value={q}
            placeholder={t(
              "Learn skills for remote jobs",
              "घर से काम के लिए कौशल सीखें",
            )}
            onChange={(e) => type(e.target.value)}
          />
        </label>
        <p>
          {t(
            "Matching runs here. Leave out IDs and personal details. Your browser may process speech online.",
            "मिलान यहीं होता है। पहचान नंबर और निजी जानकारी न दें। ब्राउज़र आवाज़ ऑनलाइन प्रोसेस कर सकता है।",
          )}
        </p>
        <div className="actions">
          <button className="primary">
            {t("Build my plan", "मेरी योजना बनाएँ")}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              submit("");
              type("");
              select(undefined);
              show("");
              run(0);
            }}
          >
            {t("Reset plan", "योजना हटाएँ")}
          </button>
        </div>
      </form>
      <div className="hyGrid">
        {agents.map((a, n) => {
          const Icon = icons[n];
          return (
            <button
              key={a.id}
              className="secondary"
              aria-pressed={a === agent}
              onClick={() => start(a.sample[i], a)}
            >
              <Icon aria-hidden />
              {a.name[i]}
            </button>
          );
        })}
      </div>
      {query && (
        <section className="hyResult" key={request + "-" + hi}>
          <h2 tabIndex={-1} ref={result}>
            {agent
              ? agent.name[i]
              : t(
                  "Choose a guide above or try a different goal.",
                  "ऊपर कोई गाइड चुनें या दूसरा लक्ष्य लिखें।",
                )}
          </h2>
          {agent && (
            <>
              <p>{agent.action[i]}</p>
              <Link to={agent.url}>{agent.link[i]} →</Link>
              {matches
                .filter((x) => x !== agent)
                .map((a) => (
                  <button
                    className="secondary"
                    key={a.id}
                    onClick={() => start(query, a)}
                  >
                    {t("Also try", "यह भी देखें")} · {a.name[i]}
                  </button>
                ))}
              <Results agent={agent} query={query} hi={hi} />
              <Ergo key={agent.id} task={agent.id} hi={hi} onAnswer={show} />
              <Plan ids={ids} hi={hi} />
              <HostedPlan ids={ids} hi={hi} onAnswer={show} />
            </>
          )}
        </section>
      )}
    </div>
  );
}

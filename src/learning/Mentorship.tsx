import { useCopy } from "../copy";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CalendarDays, Route } from "lucide-react";
import { Dialog } from "../Dialog";
import { goals, mentors, paths } from "./catalog";
import { dayInIndia, ratings, type LearningStore, type Session } from "./state";

function Choice({
  label,
  options,
  current,
  change,
}: {
  label: string;
  options: string[];
  current: string;
  change: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={current} onChange={(e) => change(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
function Request({
  who,
  preferred,
  language,
  format,
  close,
  save,
}: {
  who: number;
  preferred: number;
  language: string;
  format: string;
  close: () => void;
  save: (s: Session) => void;
}) {
  const copy = useCopy();

  const person = mentors[who];
  const [failed, error] = useState(false);
  return (
    <Dialog title={"Request a session with " + person.name} close={close}>
      <p>
        {copy(
          "Simulated 30-minute slot in India time. No mentor will be contacted.",
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const date = String(form.get("date"));
          if (date <= dayInIndia()) {
            error(true);
            return;
          }
          save({
            who,
            track: Number(form.get("track")),
            date,
            format: String(form.get("format")),
            language: String(form.get("language")),
            goal: String(form.get("goal")),
            finished: false,
          });
        }}
      >
        <label>
          {copy("Career path")}
          <select
            name="track"
            defaultValue={
              person.tracks.includes(preferred) ? preferred : person.tracks[0]
            }
          >
            {person.tracks.map((i) => (
              <option value={i} key={i}>
                {paths[i].name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy("Session goal")}
          <select name="goal">
            {goals.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          {copy("Session language")}
          <select
            name="language"
            defaultValue={language === "All" ? person.languages[0] : language}
          >
            {person.languages.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          {copy("Session format")}
          <select
            name="format"
            defaultValue={format === "All" ? person.formats[0] : format}
          >
            {person.formats.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          {copy("Demo slot")}
          <select name="date">
            {[1, 3, 5].map((n) => (
              <option key={n} value={dayInIndia(n)}>
                {dayInIndia(n)} · {person.time} IST
              </option>
            ))}
          </select>
        </label>
        {failed && <p role="alert">{copy("Select a future slot.")}</p>}
        <button className="primary">{copy("Save demo request")}</button>
      </form>
    </Dialog>
  );
}
export function Mentorship({ store: s }: { store: LearningStore }) {
  const copy = useCopy();

  const location = useLocation();
  const { model, update } = s;
  const [topic, setTopic] = useState(
    location.state?.match ? s.path.name : "All",
  );
  const [language, lang] = useState("All"),
    [format, setFormat] = useState("All");
  const [who, pick] = useState<number>(),
    [mine, show] = useState(false),
    [message, say] = useState("");
  const preferred =
    topic === "All" ? model.track : paths.findIndex((p) => p.name === topic);
  const found = mentors
    .map((m, i) => ({ ...m, i }))
    .filter(
      (m) =>
        (topic === "All" || m.tracks.includes(preferred)) &&
        (language === "All" || m.languages.includes(language)) &&
        (format === "All" || m.formats.includes(format)),
    )
    .sort(
      (a, b) =>
        Number(b.tracks.includes(model.track)) -
        Number(a.tracks.includes(model.track)),
    );
  function save(list: Session[], notice: string) {
    update({ sessions: list });
    say(notice);
  }
  function change(index: number, delta: Partial<Session>, notice: string) {
    save(
      model.sessions.map((v, j) => (j === index ? { ...v, ...delta } : v)),
      notice,
    );
  }
  return (
    <div className="study">
      <div className="studyRow">
        <span className="badge">{copy("Fictional mentors · Local demo")}</span>
        <Link className="secondary" to="/learning">
          <Route size={18} />
          {copy("My roadmap")}
        </Link>
      </div>
      <h1>{copy("Mentorship")}</h1>
      <p>
        {copy(
          "Practise requesting a session. No real bookings, calls or messages are made.",
        )}
      </p>
      {s.failed && (
        <p role="alert">
          {copy(
            "Browser storage unavailable or unreadable. Changes may be lost on reload.",
          )}
        </p>
      )}
      <div className="studyRow tabs">
        {[
          "Discover mentors",
          "My sessions (" + model.sessions.length + ")",
        ].map((name, i) => (
          <button
            key={i}
            aria-pressed={mine === !!i}
            onClick={() => {
              show(!!i);
              say("");
            }}
            className={mine === !!i ? "primary" : "secondary"}
          >
            {name}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
      {mine ? (
        <section>
          {!model.sessions.length && (
            <p className="studyBox">
              {copy(
                "No sessions saved. Choose Discover mentors to request one.",
              )}
            </p>
          )}
          {model.sessions.map((v, i) => {
            const m = mentors[v.who];
            return (
              <article className="studyBox" key={v.who + "-" + i}>
                <div className="studyRow">
                  <h2>{m.name}</h2>
                  <span className="badge">
                    {v.finished
                      ? copy("Completed demo")
                      : v.date < dayInIndia()
                        ? copy("Past request")
                        : copy("Requested · demo")}
                  </span>
                </div>
                <h3>
                  {paths[v.track].name} · {v.goal}
                </h3>
                <p>
                  {v.date} · {m.time} IST · {v.language} · {v.format}
                </p>
                {v.finished ? (
                  <Choice
                    label="Practice feedback"
                    options={["No feedback", ...ratings]}
                    current={v.rating || "No feedback"}
                    change={(rating) =>
                      change(
                        i,
                        {
                          rating: rating === "No feedback" ? undefined : rating,
                        },
                        "Feedback saved locally.",
                      )
                    }
                  />
                ) : null}
                <div className="studyRow">
                  {!v.finished && (
                    <button
                      className="primary"
                      onClick={() =>
                        change(
                          i,
                          { finished: true },
                          "Demo completed. You can practise giving feedback.",
                        )
                      }
                    >
                      {copy("Simulate completion")}
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={() =>
                      save(
                        model.sessions.filter((_, j) => i !== j),
                        "Record removed from this device.",
                      )
                    }
                  >
                    {v.finished
                      ? copy("Remove record")
                      : copy("Cancel request")}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <>
          <section className="studyBox" aria-label="Mentor filters">
            <div className="studyFields">
              <Choice
                label="Career area"
                options={["All", ...paths.map((p) => p.name)]}
                current={topic}
                change={setTopic}
              />
              <Choice
                label="Language"
                options={["All", "Hindi", "English"]}
                current={language}
                change={lang}
              />
              <Choice
                label="Meeting format"
                options={["All", "Text chat", "Captioned video", "Audio"]}
                current={format}
                change={setFormat}
              />
            </div>
            <div className="studyRow">
              <strong role="status">
                {found.length}{" "}
                {found.length === 1 ? copy("mentor") : copy("mentors")}
              </strong>
              <button
                className="secondary"
                onClick={() => {
                  setTopic("All");
                  lang("All");
                  setFormat("All");
                }}
              >
                {copy("Clear filters")}
              </button>
            </div>
          </section>
          {!found.length && (
            <p className="studyBox">
              {copy("No matches. Try a different language or format.")}
            </p>
          )}
          <div className="people">
            {found.map((m) => {
              const active = model.sessions.some(
                (r) => r.who === m.i && !r.finished,
              );
              return (
                <article key={m.i} className="studyBox">
                  <div className="studyRow">
                    <b className="initials" aria-hidden="true">
                      {m.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </b>
                    {m.tracks.includes(model.track) && (
                      <strong>{copy("Matches your goal")}</strong>
                    )}
                  </div>
                  <h2>{m.name}</h2>
                  <strong>{m.role}</strong>
                  <p>{m.focus}</p>
                  <p>
                    {m.languages.join(" · ")}
                    <br />
                    {m.formats.join(" · ")}
                  </p>
                  <div className="slot">
                    <CalendarDays size={17} />
                    {copy("Sample slot ·")} {m.time} IST
                  </div>
                  <button
                    className="primary"
                    aria-label={
                      (active ? "View request" : "Request session") +
                      " with " +
                      m.name
                    }
                    onClick={() => (active ? show(true) : pick(m.i))}
                  >
                    {active ? copy("View request") : copy("Request session")}
                  </button>
                </article>
              );
            })}
          </div>
        </>
      )}
      {who !== undefined && (
        <Request
          who={who}
          preferred={preferred}
          language={language}
          format={format}
          close={() => pick(undefined)}
          save={(v) => {
            save([v, ...model.sessions], "Request saved on this device only.");
            pick(undefined);
            show(true);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </div>
  );
}

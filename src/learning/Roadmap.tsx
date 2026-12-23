import { useLang } from "../language";
import { useCopy } from "../copy";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  MessagesSquare,
  Route,
} from "lucide-react";
import { Dialog } from "../Dialog";
import { paths, paceOptions } from "./catalog";
import type { LearningStore } from "./state";
import "./learning.css";
export function LearningSummary({ store: s }: { store: LearningStore }) {
  const copy = useCopy();

  return (
    <section className="panel study">
      <h2>{copy("My learning")}</h2>
      <p>
        {s.path.name} · {s.plan.done.length} {copy("of 5 steps complete ·")}{" "}
        {s.model.sessions.filter((t) => !t.finished).length}{" "}
        {copy("pending demo requests")}
      </p>
      <div className="studyRow">
        <Link to="/learning" className="primary">
          <Route size={18} />
          {copy("Learning roadmap")}
        </Link>
        <Link to="/mentors" className="secondary">
          <MessagesSquare size={18} />
          {copy("Mentorship")}
        </Link>
      </div>
    </section>
  );
}
function Assessment({ s, close }: { s: LearningStore; close: () => void }) {
  const copy = useCopy();

  return (
    <Dialog title="Skill check" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          s.edit({
            answers: s.path.lessons.map((_, i) => Number(data.get("q" + i))),
          });
          close();
        }}
      >
        <p>
          {s.path.name}{" "}
          {copy(
            "· Answer three questions. Topics to practise will move to the top of your roadmap.",
          )}
        </p>
        {s.path.lessons.map((l, i) => (
          <fieldset key={l.name}>
            <legend>
              {i + 1}. {l.question}
            </legend>
            {l.choices.map((c, j) => (
              <label key={j} className="studyOption">
                <input type="radio" name={"q" + i} value={j} required />
                {c}
              </label>
            ))}
          </fieldset>
        ))}
        <button className="primary">{copy("Update roadmap")}</button>
      </form>
    </Dialog>
  );
}
export function Roadmap({ store: s }: { store: LearningStore }) {
  const copy = useCopy();

  const { t } = useLang();
  const [quiz, open] = useState(false);
  const { model, path, plan, edit } = s;
  const checked = plan.answers.length > 0;
  const missed = path.lessons.map(
    (l, i) => checked && plan.answers[i] !== l.correct,
  );
  const tasks = [
    ...path.lessons.map((l) => ({ name: l.name, action: l.action, hours: 1 })),
    { name: path.project, action: path.brief, hours: 3 },
    { name: "Prepare for interviews", action: path.career, hours: 1 },
  ];
  const order = [0, 1, 2]
    .sort((a, b) => Number(missed[b]) - Number(missed[a]))
    .concat([3, 4]);
  const remaining = order.filter((i) => !plan.done.includes(i));
  const weeks = Math.ceil(
    remaining.reduce((n, i) => n + tasks[i].hours, 0) / [1, 3, 5][model.pace],
  );
  return (
    <div className="study">
      <div className="studyRow">
        <span className="badge">{copy("Career development")}</span>
        <Link className="secondary" state={{ match: true }} to="/mentors">
          <MessagesSquare size={19} />
          {copy("Find a mentor")}
        </Link>
      </div>
      <h1>{copy("Learning Roadmap")}</h1>
      <p>
        {copy(
          "Choose a role and a pace. Your checklist is saved separately for each role on this device.",
        )}
      </p>
      {s.failed && (
        <p role="alert">
          {copy(
            "Saved learning data unavailable. Changes may last only until you reload.",
          )}
        </p>
      )}
      <section className="studyBox">
        <div className="studyFields">
          <label>
            {copy("Career goal")}
            <select
              value={model.track}
              onChange={(e) => s.update({ track: +e.target.value })}
            >
              {paths.map((p, i) => (
                <option key={i} value={i}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {copy("Study pace")}
            <select
              value={model.pace}
              onChange={(e) => s.update({ pace: +e.target.value })}
            >
              {paceOptions.map((p, i) => (
                <option key={i} value={i}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="studyRow">
          <h2>{path.skill}</h2>
          <strong role="status">
            {plan.done.length} {copy("of 5 complete ·")} {plan.done.length * 20}
            %
          </strong>
        </div>
        <div
          className="skillTrail"
          role="group"
          aria-label={t("Jump to practice", "अभ्यास चुनें")}
        >
          {order.map((i, n) => (
            <button
              key={i}
              data-step={
                plan.done.includes(i)
                  ? "done"
                  : i === remaining[0]
                    ? "current"
                    : "later"
              }
              onClick={() => {
                const el = document.getElementById("task-" + i);
                el?.focus();
                el?.scrollIntoView({ block: "center" });
              }}
            >
              <strong>
                {plan.done.includes(i)
                  ? t("✓ Done", "✓ पूरा")
                  : i === remaining[0]
                    ? t("Up next", "अगला कदम")
                    : t("Step ", "चरण ") + (n + 1)}
              </strong>
              {tasks[i].name}
            </button>
          ))}
        </div>
        <progress
          max={5}
          value={plan.done.length}
          aria-label="Roadmap completion"
        />
        <p>
          {weeks
            ? "About " +
              weeks +
              " " +
              (weeks === 1 ? "week" : "weeks") +
              " of practice left at this pace, excluding external courses."
            : copy("Checklist complete. Keep your project as a work sample.")}
        </p>
        <div className="studyRow">
          <button className="primary" onClick={() => open(true)}>
            <ClipboardCheck size={18} />
            {checked ? copy("Retake skill check") : copy("Take skill check")}
          </button>
          {checked ? (
            <strong role="status">
              {3 - missed.filter(Boolean).length}
              {copy("/3 correct ·")}{" "}
              {missed.some(Boolean)
                ? copy("Review missed topics first")
                : copy("Ready to practise")}
            </strong>
          ) : (
            <p>{copy("3 questions to personalise the order")}</p>
          )}
        </div>
        {checked && (
          <details>
            <summary>{copy("Review answers")}</summary>
            {path.lessons.map((l, i) => (
              <div key={i}>
                <h3>
                  {l.name} · {missed[i] ? copy("Review") : copy("Correct")}
                </h3>
                <p>
                  {copy("Your choice —")} {l.choices[plan.answers[i]]}
                </p>
                <p>
                  {copy("Answer —")} {l.choices[l.correct]}. {l.why}
                </p>
              </div>
            ))}
          </details>
        )}
      </section>
      <div className="learnGrid">
        <section>
          <h2>{copy("Practice plan")}</h2>
          <ol className="practice">
            {order.map((i) => (
              <li className="studyBox" key={model.track + "-" + i}>
                <label className="studyOption">
                  <input
                    id={"task-" + i}
                    type="checkbox"
                    checked={plan.done.includes(i)}
                    onChange={(e) =>
                      edit({
                        done: e.target.checked
                          ? [...plan.done, i]
                          : plan.done.filter((n) => n !== i),
                      })
                    }
                  />
                  {tasks[i].name}
                </label>
                <p>{tasks[i].action}</p>
                <strong>
                  {plan.done.includes(i)
                    ? copy("Completed")
                    : remaining[0] === i
                      ? copy("Up next")
                      : i === 3
                        ? copy("Portfolio project")
                        : missed[i]
                          ? copy("Review")
                          : copy("Practice")}{" "}
                  · {tasks[i].hours} {copy("h")}
                </strong>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2>{copy("Free learning resources")}</h2>
          {path.courses.map((c) => (
            <article className="studyBox" key={c.url}>
              <div className="studyRow">
                <BookOpen size={20} />
                <strong>{c.format}</strong>
              </div>
              <h3>{c.title}</h3>
              <p>{c.cost}</p>
              <a href={c.url}>
                {copy("Open resource")} <ArrowUpRight size={16} />
              </a>
              {c.proof && <a href={c.proof}>{copy("Certificate rules ↗")}</a>}
            </article>
          ))}
          <p>
            {copy(
              "Reviewed 13 Dec 2026. Confirm prices and access features with each provider. Abiliti360 does not issue credentials.",
            )}
          </p>
          <div className="studyBox">
            <h3>{copy("Study your way")}</h3>
            <p>
              {copy(
                "Use the text exercises here at your own pace. You can enlarge the text or increase contrast in settings. External sites have their own controls.",
              )}
            </p>
            <Link to="/settings">{copy("Reading settings →")}</Link>
            <Link to="/jobs">{copy("Explore jobs and internships →")}</Link>
          </div>
        </section>
      </div>
      {quiz && <Assessment s={s} close={() => open(false)} />}
    </div>
  );
}

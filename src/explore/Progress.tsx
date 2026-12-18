import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../language";
import "./progress.css";
export type QuizState = {
  rounds: { options: string[]; correct: number }[];
  round: number;
  answer: number;
  score: number;
};
type Progress = {
  done: number[];
  best: number | null;
  level: number;
  nextLevel: number;
  quiz?: QuizState;
};
const key = "abiliti360.practice.v1";
const empty: Progress = { done: [], best: null, level: 0, nextLevel: 1 };
const within = (n: number, min: number, max: number) =>
  Number.isInteger(n) && n >= min && n <= max;
function valid(q: QuizState) {
  return (
    q &&
    within(q.round, 0, 4) &&
    within(q.answer, -1, 3) &&
    within(q.score, 0, q.round + Number(q.answer !== -1)) &&
    Array.isArray(q.rounds) &&
    q.rounds.length === 5 &&
    q.rounds.every(
      (row) =>
        row &&
        within(row.correct, 0, 3) &&
        Array.isArray(row.options) &&
        row.options.length === 4 &&
        new Set(row.options).size === 4 &&
        row.options.every(
          (l: string) => typeof l === "string" && /^[a-z]$/.test(l),
        ),
    )
  );
}
function read() {
  try {
    const s = JSON.parse(localStorage.getItem(key) || "{}");
    return {
      data: {
        done: Array.isArray(s?.done)
          ? Array.from(
              new Set<number>(s.done.filter((x: number) => within(x, 0, 5))),
            )
          : [],
        best: within(s?.best, 0, 5) ? s.best : null,
        level: within(s?.level, 0, 5) ? s.level : 0,
        nextLevel: within(s?.nextLevel, 1, 5) ? s.nextLevel : 1,
        quiz: valid(s?.quiz) ? s.quiz : undefined,
      } as Progress,
      temporary: false,
    };
  } catch {
    return { data: empty, temporary: true };
  }
}
let current = read();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) {
    current = read();
    listeners.forEach((fn) => fn());
  }
});
export function usePractice() {
  return useSyncExternalStore(subscribe, () => current);
}
export function savePractice(change: (s: Progress) => Progress) {
  const data = change(current.data);
  try {
    if (data === empty) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(data));
    current = { data, temporary: false };
  } catch {
    current = { data, temporary: true };
  }
  listeners.forEach((fn) => fn());
}
export function PracticeSummary() {
  const { t } = useLang();
  const { data: s, temporary } = usePractice();
  const [confirm, ask] = useState(false);
  const lesson = Array.from({ length: 6 }, (_, i) => i).find(
    (n) => !s.done.includes(n),
  );
  return (
    <section className="practiceSummary" aria-labelledby="practice-title">
      <h2 id="practice-title">
        {t("Lesson and game progress", "पाठ और खेल की प्रगति")}
      </h2>
      <p>
        {temporary
          ? t(
              "Storage unavailable. Progress is temporary.",
              "स्टोरेज उपलब्ध नहीं है। प्रगति अस्थायी है।",
            )
          : t(
              "Saved in this browser. Anyone using it can see these results.",
              "इसी ब्राउज़र में सहेजा गया। इसका उपयोग करने वाले सभी लोग ये परिणाम देख सकते हैं।",
            )}
      </p>
      <div className="practiceLinks">
        <Link
          to={
            lesson === undefined
              ? "/academy"
              : "/academy?topic=" +
                (lesson >= 3 ? "braille" : "isl") +
                "&lesson=" +
                lesson
          }
        >
          <strong>
            {t("Lessons", "पाठ")} · {s.done.length}/6
          </strong>
          <progress
            aria-label={t("Lessons completed", "पूरे हुए पाठ")}
            max={6}
            value={s.done.length}
          />
          {lesson === undefined
            ? t("Review lessons", "पाठ दोहराएँ")
            : t("Next lesson", "अगला पाठ") +
              " · " +
              (lesson >= 3 ? t("Braille", "ब्रेल") : t("ISL", "सांकेतिक भाषा")) +
              " " +
              ((lesson % 3) + 1)}{" "}
          →
        </Link>
        <Link to="/games">
          <strong>{t("Braille quiz", "ब्रेल क्विज़")}</strong>
          <span>
            {t("Best score", "सर्वश्रेष्ठ अंक")} ·{" "}
            {s.best === null ? "—" : s.best + "/5"}
          </span>
          {s.quiz
            ? t("Resume question ", "सवाल जारी रखें ") + (s.quiz.round + 1)
            : t("Start quiz", "क्विज़ शुरू करें")}{" "}
          →
        </Link>
        <Link to="/games?game=echo">
          <strong>{t("Word echo", "शब्द दोहराएँ")}</strong>
          <span>
            {t("Highest level cleared", "सबसे ऊँचा पूरा स्तर")} · {s.level}/5
          </span>
          {t("Play level ", "स्तर खेलें ") + s.nextLevel} →
        </Link>
      </div>
      {confirm ? (
        <div className="actions">
          <p>
            {t(
              "Clear lesson checks, saved quiz and game scores on this device?",
              "इस डिवाइस से पाठ, अधूरा क्विज़ और खेल के अंक हटाएँ?",
            )}
          </p>
          <button onClick={() => ask(false)}>
            {t("Keep progress", "प्रगति रखें")}
          </button>
          <button
            onClick={() => {
              savePractice(() => empty);
              ask(false);
            }}
          >
            {t("Yes, clear practice", "हाँ, अभ्यास हटाएँ")}
          </button>
        </div>
      ) : (
        <button onClick={() => ask(true)}>
          {t("Reset lesson and game progress", "पाठ और खेल की प्रगति हटाएँ")}
        </button>
      )}
    </section>
  );
}

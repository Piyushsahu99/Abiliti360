import { connected, platformCall, PlatformError } from "../platform";
import {
  type ReactNode,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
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
type Store = {
  data: Progress;
  temporary: boolean;
  owner?: string;
  revision?: string;
  phase?: "loading" | "saving" | "saved" | "failed" | "conflict" | "offline";
};
let current: Store = read();
let pending = Promise.resolve();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function publish(s: Store) {
  current = s;
  listeners.forEach((fn) => fn());
}
window.addEventListener("storage", (e) => {
  if (!current.revision && !current.phase && (e.key === key || e.key === null))
    publish({ ...read(), owner: current.owner });
});
window.addEventListener("beforeunload", (e) => {
  if (current.phase === "saving" || current.phase === "failed") {
    e.preventDefault();
    e.returnValue = true;
  }
});
export function usePractice() {
  return useSyncExternalStore(subscribe, () => current);
}
export function clearPracticeSession() {
  publish(read());
}
export async function deletePracticeAccount() {
  await pending;
  await platformCall("practiceDelete");
  clearPracticeSession();
}
async function loadAccount() {
  await pending;
  await import("../auth/client");
  const { fetchAuthSession } = await import("aws-amplify/auth");
  const owner = (await fetchAuthSession()).tokens?.accessToken.payload.sub;
  if (!owner) return read();
  if (
    current.owner === owner &&
    ["conflict", "failed"].includes(current.phase || "")
  )
    return current;
  const response = await platformCall("practiceGet", undefined, {}, owner);
  if (response.revision === null) return { ...read(), owner };
  if (!response.revision || !response.data) throw Error();
  return {
    owner,
    data: response.data,
    revision: response.revision,
    temporary: false,
    phase: "saved" as const,
  };
}
function sync(data: Progress) {
  const owner = current.owner;
  if (!owner) return;
  publish({ ...current, data, phase: "saving" });
  pending = pending.then(async () => {
    if (current.owner !== owner || current.phase !== "saving") return;
    const sent = current.data;
    try {
      const result = await platformCall(
        "practiceSave",
        undefined,
        { data: sent, revision: current.revision ?? null },
        owner,
      );
      if (!result.revision) throw Error();
      if (current.owner === owner)
        publish({
          ...current,
          revision: result.revision,
          phase: sent === current.data ? "saved" : "saving",
        });
    } catch (error) {
      if (current.owner === owner)
        publish({
          ...current,
          phase:
            error instanceof PlatformError && error.status === 409
              ? "conflict"
              : "failed",
        });
    }
  });
}
export function savePractice(change: (s: Progress) => Progress) {
  const data = change(current.data);
  if (current.revision || current.phase === "saving") {
    if (current.phase === "failed" || current.phase === "conflict") {
      publish({ ...current, data });
      return;
    }
    sync(data);
    return;
  }
  if (current.phase === "failed" || current.phase === "conflict") return;
  try {
    if (data === empty) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(data));
    publish({ ...current, data, temporary: false });
  } catch {
    publish({ ...current, data, temporary: true });
  }
}
export function PracticeGate({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const [ready, set] = useState(!connected);
  const [attempt, retry] = useState(0);
  const s = usePractice();
  useEffect(() => {
    if (!connected) return;
    let live = true;
    loadAccount()
      .then((value) => {
        if (live) publish(value);
      })
      .catch(() => {
        if (live) publish({ ...read(), phase: "offline" });
      })
      .finally(() => {
        if (live) set(true);
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  function reload() {
    publish(read());
    set(false);
    retry((n) => n + 1);
  }
  if (!ready)
    return (
      <p role="status">
        {t("Checking practice progress…", "अभ्यास की प्रगति जाँच रहे हैं…")}
      </p>
    );
  return (
    <>
      {s.phase && (
        <div className="practiceNotice">
          {s.phase === "offline" ? (
            <>
              <span role="alert">
                {t(
                  "Account unavailable. Using this browser’s separate progress.",
                  "खाता उपलब्ध नहीं है। इस ब्राउज़र की अलग प्रगति दिखाई जा रही है।",
                )}
              </span>
              <button onClick={reload}>
                {t("Retry connection", "फिर जुड़ें")}
              </button>
            </>
          ) : s.phase === "failed" || s.phase === "conflict" ? (
            <>
              <span role="alert">
                {s.phase === "conflict"
                  ? t(
                      "Another device changed your progress. Your latest edits have not been uploaded.",
                      "दूसरे डिवाइस पर प्रगति बदली। आपके नए बदलाव अपलोड नहीं हुए।",
                    )
                  : t(
                      "Progress could not sync. Keep this tab open and retry.",
                      "प्रगति सहेजी नहीं गई। टैब खुला रखें और फिर कोशिश करें।",
                    )}
              </span>
              {s.phase === "failed" && (
                <button onClick={() => sync(s.data)}>
                  {t("Retry sync", "फिर सहेजें")}
                </button>
              )}
              <button onClick={reload}>
                {t(
                  "Discard unsaved edits and reload",
                  "असहेजे बदलाव हटाकर फिर लोड करें",
                )}
              </button>
            </>
          ) : (
            <>
              <span role="status">
                {s.phase === "saving"
                  ? t("Saving to account…", "खाते में सहेज रहे हैं…")
                  : t("Saved to your account", "खाते में सहेजा गया")}
              </span>
              {s.phase === "saved" && (
                <button onClick={reload}>
                  {t("Refresh progress", "प्रगति फिर देखें")}
                </button>
              )}
            </>
          )}
        </div>
      )}
      {children}
    </>
  );
}
export function PracticeSummary() {
  const { t } = useLang();
  const { data: s, temporary, owner, revision, phase } = usePractice();
  const [confirm, ask] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  function stopSync() {
    if (!owner || current.owner !== owner || current.phase !== "saved") return;
    setDeleteError(false);
    publish({ ...current, phase: "saving" });
    pending = pending.then(async () => {
      try {
        await platformCall("practiceDelete", undefined, {}, owner);
        if (current.owner === owner) publish({ ...read(), owner });
        ask(false);
      } catch {
        if (current.owner === owner) publish({ ...current, phase: "saved" });
        setDeleteError(true);
      }
    });
  }
  const lesson = Array.from({ length: 6 }, (_, i) => i).find(
    (n) => !s.done.includes(n),
  );
  return (
    <section className="practiceSummary" aria-labelledby="practice-title">
      <h2 id="practice-title">
        {t("Lesson and game progress", "पाठ और खेल की प्रगति")}
      </h2>
      <p>
        {revision
          ? t(
              "Sign in on another device to continue. Browser-only progress stays separate.",
              "दूसरे डिवाइस पर लॉग इन कर आगे बढ़ें। ब्राउज़र की प्रगति अलग है।",
            )
          : temporary
            ? t(
                "Storage unavailable. Progress is temporary.",
                "स्टोरेज उपलब्ध नहीं है। प्रगति अस्थायी है।",
              )
            : t(
                "Saved in this browser. Anyone using it can see these results.",
                "इसी ब्राउज़र में सहेजा गया। इसका उपयोग करने वाले सभी लोग ये परिणाम देख सकते हैं।",
              )}
      </p>
      {owner && !revision && !phase && (
        <div className="syncChoice">
          <p>
            {t(
              "Sync these six lesson checks, quiz answers and game scores across devices. Only enable this if the progress below is yours. The browser copy will remain separate.",
              "छह पाठों की स्थिति, क्विज़ और अंक अपने खाते में सहेजें। तभी चालू करें जब नीचे की प्रगति आपकी हो। ब्राउज़र की कॉपी अलग रहेगी।",
            )}
          </p>
          <button onClick={() => sync(s)}>
            {t("Sync this progress to my account", "मेरी प्रगति खाते में सहेजें")}
          </button>
          <button onClick={() => sync(empty)}>
            {t("Start fresh on my account", "खाते में नई शुरुआत करें")}
          </button>
        </div>
      )}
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
      {phase === "saving" ||
      phase === "failed" ||
      phase === "conflict" ? null : confirm ? (
        <div className="actions">
          <p>
            {revision
              ? t(
                  "Clear the synced practice record across devices?",
                  "सभी डिवाइस पर खाते का अभ्यास साफ़ करें?",
                )
              : t(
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
          {revision && (
            <>
              <p>
                {t(
                  "Stopping sync deletes all account practice progress across devices. Separate browser progress stays on this device.",
                  "सिंक बंद करने पर सभी डिवाइस से खाते की अभ्यास प्रगति हटेगी। इस ब्राउज़र की अलग प्रगति बनी रहेगी।",
                )}
              </p>
              <button onClick={stopSync}>
                {t(
                  "Delete account copy and stop sync",
                  "खाते की कॉपी हटाएँ और सिंक बंद करें",
                )}
              </button>
              {deleteError && (
                <p role="alert">
                  {t(
                    "Could not confirm deletion. Reload to check and try again.",
                    "हटाने की पुष्टि नहीं हुई। पेज फिर खोलें और दोबारा कोशिश करें।",
                  )}
                </p>
              )}
            </>
          )}
        </div>
      ) : (
        <button onClick={() => ask(true)}>
          {t("Reset lesson and game progress", "पाठ और खेल की प्रगति हटाएँ")}
        </button>
      )}
    </section>
  );
}

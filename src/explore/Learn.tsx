import { usePractice, savePractice } from "./Progress";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, Headphones, Grid3X3, Layers, Hand, ShieldCheck, MessagesSquare, Shapes, PlayCircle, ExternalLink, RotateCcw } from "lucide-react";
import { useLang } from "../language";
import { SignFinder } from "./SignFinder";
import { FreeResources } from "./FreeResources";
import { MemoryMatch, SignPractice } from "./AccessibleGames";
import SkillGames, { skillTitles, type SkillGame } from "./SkillGames";

const videos = [
  [
    "U66xltPxeGw",
    "Greetings in ISL",
    "भारतीय सांकेतिक भाषा में अभिवादन",
    "Pause after a greeting. Repeat the hand movement and facial expression together.",
    "अभिवादन पर रुकें। हाथ की गति और चेहरे के भाव साथ दोहराएँ।",
  ],
  [
    "FKbSCzrbtvk",
    "ISL alphabet",
    "सांकेतिक वर्णमाला",
    "Practise the first three letters of your name, then sign them in order.",
    "अपने नाम के पहले तीन अक्षरों का अभ्यास करें और उन्हें क्रम से दिखाएँ।",
  ],
  [
    "p1LNZj8Ot1Y",
    "Family signs",
    "परिवार के संकेत",
    "Choose two family members. Compare where each sign starts and ends.",
    "दो रिश्ते चुनें। दोनों संकेतों की शुरुआत और अंत की तुलना करें।",
  ],
  [
    "Fm_854JdOT8",
    "First Braille letters",
    "ब्रेल के पहले अक्षर",
    "Follow the shape of a cell, then build A, B and C below.",
    "एक सेल समझें और नीचे A, B और C बनाएँ।",
  ],
  [
    "RdbDEWqkZd0",
    "Uncontracted Braille",
    "अंग्रेज़ी ब्रेल की बुनियाद",
    "Compare letters A to J. Which patterns change by a single dot?",
    "A से J तक देखें। एक बिंदु बदलने से कौन से अक्षर बनते हैं?",
  ],
  [
    "XZyNln1p2W8",
    "Braille review",
    "ब्रेल का पुनराभ्यास",
    "Pause at each new letter and name the raised dots before continuing.",
    "हर नए अक्षर पर रुककर उभरे बिंदुओं के नंबर बताएँ।",
  ],
];
const alphabet = "abcdefghijklmnopqrstuvwxyz";
const patterns =
  "1 12 14 145 15 124 1245 125 24 245 13 123 134 1345 135 1234 12345 1235 234 2345 136 1236 2456 1346 13456 1356".split(
    " ",
  );
function Listen({ text, label }: { text: string; label?: string }) {
  const { hi, t } = useLang();
  const [state, set] = useState<"idle" | "reading" | "failed">("idle");
  const active = useRef<SpeechSynthesisUtterance | null>(null);
  function stop() {
    if (active.current) {
      active.current = null;
      window.speechSynthesis.cancel();
      set("idle");
    }
  }
  useEffect(() => {
    set("idle");
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") stop();
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("practice-stop", stop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("practice-stop", stop);
      if (active.current) {
        active.current = null;
        window.speechSynthesis.cancel();
      }
    };
  }, [text, hi]);
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
  function read() {
    if (active.current) {
      stop();
      return;
    }
    window.dispatchEvent(new Event("practice-stop"));
    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = hi ? "hi-IN" : "en-IN";
    msg.rate = 0.8;
    active.current = msg;
    function finish(result: "idle" | "failed") {
      if (active.current === msg) {
        active.current = null;
        set(result);
      }
    }
    msg.onend = () => finish("idle");
    msg.onerror = () => finish("failed");
    set("reading");
    try {
      window.speechSynthesis.speak(msg);
    } catch {
      finish("failed");
    }
  }
  return (
    <>
      <button type="button" onClick={read}>
        {state === "reading"
          ? t("Stop reading", "पढ़ना रोकें")
          : t("Listen", "सुनें")}
        {label && <span className="sr-only"> {label}</span>}
      </button>
      {state === "failed" && (
        <p role="alert">
          {t(
            "Audio unavailable. Use your screen reader.",
            "ऑडियो उपलब्ध नहीं। स्क्रीन रीडर का उपयोग करें।",
          )}
        </p>
      )}
    </>
  );
}
function Cell({ pattern }: { pattern: string }) {
  return (
    <div className="exCell" aria-hidden>
      {[1, 4, 2, 5, 3, 6].map((n) => (
        <span key={n} className={pattern.includes(String(n)) ? "raised" : ""}>
          {n}
        </span>
      ))}
    </div>
  );
}
function Braille() {
  const { t } = useLang();
  const [word, type] = useState("cat"),
    [index, select] = useState(0);
  const letters = word.toLowerCase().replace(/[^a-z]/g, "");
  const dots = patterns[alphabet.indexOf(letters[index])];
  return (
    <section className="exBox">
      <h2>{t("Build a Braille cell", "ब्रेल सेल बनाएँ")}</h2>
      <p>
        {t(
          "In reading order, dots 1, 2, 3 run down the left side and 4, 5, 6 down the right. A uses dot 1. Add dot 2 to make B.",
          "पढ़ते समय बाईं ओर ऊपर से 1, 2, 3 और दाईं ओर 4, 5, 6 हैं। A के लिए बिंदु 1 है। बिंदु 2 जोड़ने पर B बनता है।",
        )}
      </p>
      <label>
        {t("English letters only (up to 24)", "सिर्फ़ अंग्रेज़ी अक्षर (अधिकतम 24)")}
        <input
          value={word}
          autoComplete="off"
          maxLength={24}
          spellCheck={false}
          onChange={(e) => {
            type(e.target.value);
            select(0);
          }}
        />
      </label>
      {letters.length !== word.length && (
        <p role="status">
          {t(
            "Spaces and other characters are skipped. This exercise ignores capitals.",
            "खाली जगह और अन्य चिह्न छोड़ दिए जाते हैं। बड़े और छोटे अक्षर एक जैसे लिए जाते हैं।",
          )}
        </p>
      )}
      {dots && (
        <>
          <div className="exRow">
            {Array.from(letters, (l, i) => (
              <button
                key={i}
                aria-label={l + " " + (i + 1)}
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <Listen
            text={
              letters[index].toUpperCase() +
              ". " +
              t("Raised dots ", "उभरे बिंदु ") +
              dots.split("").join(", ")
            }
          />
          <div className="exPattern">
            <Cell pattern={dots} />
            <strong role="status">
              {letters[index].toUpperCase()} · {t("Raised dots", "उभरे बिंदु")}{" "}
              {dots.split("").join(", ")}
            </strong>
          </div>
        </>
      )}
      <p>
        {t(
          "This is a visual and spoken letter exercise. For tactile practice, use raised dots or a Braille display.",
          "यह अक्षर देखने और सुनने का अभ्यास है। स्पर्श के अभ्यास के लिए उभरे बिंदु या ब्रेल डिस्प्ले इस्तेमाल करें।",
        )}
      </p>
      <div className="exRow">
        <Link to="/games">{t("Play the Braille quiz", "ब्रेल क्विज़ खेलें")}</Link>
        <a href="https://www.brailleauthority.org/sites/default/files/2023-09/alphabet.pdf">
          {t("Alphabet chart (PDF)", "अक्षर चार्ट (PDF)")}
        </a>
      </div>
    </section>
  );
}
export function Academy() {
  const { t } = useLang();
  const [params, change] = useSearchParams();
  const resources = params.get("topic") === "resources";
  const braille = params.get("topic") === "braille";
  const [playing, play] = useState("");
  const { data, temporary, revision } = usePractice();
  const target = params.get("lesson");
  useEffect(() => {
    if (target && /^[0-5]$/.test(target)) {
      const el = document.getElementById("lesson-" + target);
      el?.focus();
      el?.scrollIntoView({ block: "center" });
    }
  }, [target, braille]);
  return (
    <>
      <div className="exRow">
        {[false, true].map((b) => (
          <button
            key={String(b)}
            aria-pressed={!resources && braille === b}
            onClick={() => {
              play("");
              change(b ? { topic: "braille" } : {});
            }}
          >
            {b
              ? t("Braille", "ब्रेल")
              : t("Indian Sign Language", "भारतीय सांकेतिक भाषा")}
          </button>
        ))}
        <button aria-pressed={resources} onClick={()=>{play("");change({topic:"resources"});}}>{t("Free learning resources","निःशुल्क शिक्षण साधन")}</button>
      </div>
      {resources ? <FreeResources learningOnly /> : <>
      {braille ? (
        <>
          <Braille />
          <Link className="dotLink" to="/games?game=dots">
            {t("Practise spelling in Dot studio →", "बिंदु अभ्यास में शब्द बनाएँ →")}
          </Link>
        </>
      ) : (
        <section className="exBox">
          <h2>{t("Your first conversation", "पहली बातचीत")}</h2>
          <p>
            {t(
              "Start with a greeting. Fingerspell your name, then introduce someone in your family. Watch the signer’s hands, face and posture.",
              "अभिवादन से शुरू करें। उँगलियों से अपने नाम के अक्षर दिखाएँ और परिवार के किसी सदस्य का परिचय दें। हाथ, चेहरा और मुद्रा पर ध्यान दें।",
            )}
          </p>
          <a href="https://islrtc.nic.in/video-gallery/">
            {t("Visit the ISLRTC video gallery", "ISLRTC की वीडियो गैलरी देखें")} ↗
          </a>
        </section>
      )}
      {!braille && <SignFinder />}
      <h2>{t("Video lessons", "वीडियो पाठ")}</h2>
      <p>
        {t(
          "YouTube loads only when you play a lesson. If playback is blocked, use its direct link.",
          "पाठ चलाने पर ही YouTube लोड होगा। वीडियो न चले तो सीधा लिंक खोलें।",
        )}
      </p>
      <p role="status">
        {t("Lessons completed", "पूरे हुए पाठ")} · {data.done.length}/6 ·{" "}
        {revision
          ? t("Account progress", "खाते की प्रगति")
          : temporary
            ? t("Temporary progress", "अस्थायी प्रगति")
            : t("In this browser", "इस ब्राउज़र में")}
      </p>
      <div
        className="dotSteps"
        aria-label={t("Lesson shortcuts", "पाठ चुनें")}
        role="group"
      >
        {videos.map(([, en, hi], i) => (
          <button
            key={en}
            onClick={() =>
              change({
                ...(i >= 3 ? { topic: "braille" } : {}),
                lesson: String(i),
              })
            }
          >
            {data.done.includes(i)
              ? t("✓ Complete · ", "✓ पूरा · ")
              : i + 1 + " · "}
            {t(en, hi)}
          </button>
        ))}
      </div>
      <div className="exGrid">
        {videos
          .slice(braille ? 3 : 0, braille ? 6 : 3)
          .map(([id, en, hi, task, taskHi], i) => (
            <article
              className={playing === id ? "exBox lessonActive" : "exBox"}
              key={id}
            >
              <span className="exLabel">
                {t("Lesson", "पाठ")} 0{i + 1}
              </span>
              <h3 tabIndex={-1} id={"lesson-" + (i + (braille ? 3 : 0))}>
                {t(en, hi)}
              </h3>
              <p>{t(task, taskHi)}</p>
              <Listen
                label={t(en, hi)}
                text={t(en, hi) + ". " + t(task, taskHi)}
              />
              <div className="exRow">
                <button
                  aria-expanded={playing === id}
                  aria-label={
                    t(
                      playing === id ? "Close " : "Play ",
                      playing === id ? "बंद करें " : "चलाएँ ",
                    ) + t(en, hi)
                  }
                  onClick={() => {
                    window.dispatchEvent(new Event("practice-stop"));
                    play(playing === id ? "" : id);
                  }}
                >
                  <PlayCircle size={18} />
                  {playing === id ? t("Close", "बंद करें") : t("Play", "चलाएँ")}
                </button>
                <a href={"https://www.youtube.com/watch?v=" + id}>
                  YouTube <ExternalLink size={15} />
                </a>
              </div>
              {playing === id && (
                <iframe
                  key={id}
                  tabIndex={0}
                  title={t(en, hi)}
                  src={"https://www.youtube-nocookie.com/embed/" + id}
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              )}
              <label className="lessonCheck">
                <input
                  type="checkbox"
                  checked={data.done.includes(
                    videos.findIndex((v) => v[0] === id),
                  )}
                  onChange={(e) => {
                    const index = videos.findIndex((v) => v[0] === id),
                      checked = e.target.checked;
                    savePractice((s) => ({
                      ...s,
                      done: checked
                        ? [...new Set([...s.done, index])]
                        : s.done.filter((v) => v !== index),
                    }));
                  }}
                />{" "}
                {t("Mark complete", "पूरा चिह्नित करें")}
                <span className="sr-only"> {t(en, hi)}</span>
              </label>
            </article>
          ))}
      </div>
      </>}
    </>
  );
}
const shuffle = () => {
  const a = Array.from(alphabet);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const quiz = () =>
  Array.from({ length: 5 }, () => ({
    options: shuffle().slice(0, 4),
    correct: Math.floor(Math.random() * 4),
  }));
function Quiz() {
  const { t } = useLang();
  const { data } = usePractice();
  const [fresh, reset] = useState(quiz);
  const { rounds, round, answer, score } = data.quiz ?? {
    rounds: fresh,
    round: 0,
    answer: -1,
    score: 0,
  };

  const q = rounds[round],
    key = q.options[q.correct],
    dots = patterns[alphabet.indexOf(key)];
  const title = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  return (
    <section className="exBox">
      <h2 tabIndex={-1} ref={title}>
        {t("Which letter is this?", "यह कौन सा अक्षर है?")} · {round + 1}/5
      </h2>
      <div className="roundTrack" aria-hidden>
        {rounds.map((_, i) => (
          <span
            key={i}
            className={
              i < round || (i === round && answer >= 0) ? "filled" : ""
            }
          />
        ))}
      </div>
      <div className="exPattern">
        <Cell pattern={dots} />
        <strong>
          {t("Raised dots", "उभरे बिंदु")} {dots.split("").join(", ")}
        </strong>
      </div>
      <Listen
        text={
          t("Raised dots ", "उभरे बिंदु ") +
          dots.split("").join(", ") +
          ". " +
          q.options.join(", ")
        }
      />
      <div className="exRow gameTiles">
        {q.options.map((letter, i) => (
          <button
            key={i}
            data-correct={answer >= 0 && i === q.correct}
            aria-pressed={answer === i}
            disabled={answer >= 0}
            onClick={() => {
              const value = score + Number(i === q.correct);
              savePractice((s) => ({
                ...s,
                best: round === 4 ? Math.max(s.best ?? 0, value) : s.best,
                quiz: { rounds, round, answer: i, score: value },
              }));
              requestAnimationFrame(() => next.current?.focus());
            }}
          >
            {letter.toUpperCase()}
          </button>
        ))}
      </div>
      <p role="status">
        {answer >= 0 &&
          (answer === q.correct
            ? t("Correct! ", "सही! ")
            : t("Answer: ", "सही जवाब ") + key.toUpperCase() + ". ")}
        {t("Score", "अंक")} {score}/5
      </p>
      {answer >= 0 && (
        <button
          className="primary"
          ref={next}
          onClick={() => {
            if (round === 4) {
              reset(quiz());
              savePractice((s) => ({ ...s, quiz: undefined }));
            } else
              savePractice((s) => ({
                ...s,
                quiz: { rounds, round: round + 1, score, answer: -1 },
              }));
            title.current?.focus();
          }}
        >
          {round === 4
            ? t("Play again", "फिर खेलें")
            : t("Next question", "अगला सवाल")}
        </button>
      )}
      <Link to="/academy?topic=braille">
        {t("Practise letters", "अक्षर अभ्यास")}
      </Link>
    </section>
  );
}
const sequence = (n: number) =>
  Array.from({ length: n }, () => Math.floor(Math.random() * 4));
function Echo() {
  const { t } = useLang();
  const labels = [
    t("Rain", "बारिश"),
    t("Sun", "सूरज"),
    t("Moon", "चाँद"),
    t("Wind", "हवा"),
  ];
  const { data } = usePractice();
  const [seq, set] = useState(() => sequence(data.nextLevel + 2)),
    [stage, mode] = useState<"show" | "repeat" | "won" | "miss">("show"),
    [pos, step] = useState(0);
  const line = seq.map((i) => labels[i]).join(" · ");
  const heading = useRef<HTMLHeadingElement>(null);
  function show() {
    mode("show");
    step(0);
    heading.current?.focus();
  }
  return (
    <section className="exBox">
      <h2 ref={heading} tabIndex={-1}>
        {t("Word echo", "शब्द दोहराएँ")} · {seq.length}/7
      </h2>
      <p>
        {t(
          "Read or listen to the words. Hide them, then select the buttons in the same order. Words can repeat.",
          "शब्द पढ़ें या स्क्रीन रीडर से सुनें। उन्हें छिपाएँ और उसी क्रम में बटन दबाएँ। एक शब्द कई बार आ सकता है।",
        )}
      </p>
      <div className="dotTrail" aria-hidden>
        {seq.map((n, i) => (
          <span
            key={i}
            data-stage={
              stage === "won" || (stage === "repeat" && i < pos)
                ? "won"
                : stage === "repeat" && i === pos
                  ? "now"
                  : "later"
            }
          >
            {stage === "repeat" && i >= pos ? "?" : labels[n]}
          </span>
        ))}
      </div>
      <strong role="status" className={stage === "show" ? "sr-only" : ""}>
        {stage === "show"
          ? line
          : stage === "won"
            ? seq.length === 7
              ? t("All five levels complete!", "पाँचों स्तर पूरे!")
              : t("Correct sequence!", "सही क्रम!")
            : stage === "miss"
              ? t("Try again. The order was ", "फिर कोशिश करें। सही क्रम था ") +
                line
              : t("Words entered ", "चुने हुए शब्द ") + pos + "/" + seq.length}
      </strong>
      {stage === "show" && (
        <Listen text={seq.map((i) => labels[i]).join(". ") + "."} />
      )}
      {stage === "repeat" ? (
        <div className="exRow gameTiles">
          {labels.map((l, i) => (
            <button
              key={i}
              onClick={() => {
                if (seq[pos] !== i) mode("miss");
                else if (pos + 1 === seq.length) {
                  mode("won");
                  savePractice((s) => ({
                    ...s,
                    level: Math.max(s.level, seq.length - 2),
                    nextLevel: seq.length === 7 ? 1 : seq.length - 1,
                  }));
                } else step(pos + 1);
              }}
            >
              {l}
            </button>
          ))}
        </div>
      ) : (
        <button
          className="primary"
          onClick={() => {
            if (stage === "won") {
              set(sequence(seq.length === 7 ? 3 : seq.length + 1));
              show();
            } else {
              mode("repeat");
              step(0);
            }
            heading.current?.focus();
          }}
        >
          {stage === "won"
            ? seq.length === 7
              ? t("Play again", "फिर खेलें")
              : t("Next level", "अगला स्तर")
            : stage === "miss"
              ? t("Retry", "फिर कोशिश करें")
              : t("Hide and repeat", "छिपाकर दोहराएँ")}
        </button>
      )}
      <button onClick={show}>
        <RotateCcw size={16} />
        {t("Review sequence", "क्रम देखें")}
      </button>
    </section>
  );
}
function DotStudio() {
  const { t } = useLang();
  const words = ["cat", "sun", "book", "world", "quiz"];
  const [level, setLevel] = useState(0);
  const [step, advance] = useState(0);
  const [dots, setDots] = useState("");
  const [hint, show] = useState(false);
  const word = words[level],
    done = step === word.length;
  const letter = word[step]?.toUpperCase();
  const goal = patterns[alphabet.indexOf(word[step])] || "";
  const first = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  function toggle(n: string) {
    setDots((old) =>
      old.includes(n) ? old.replace(n, "") : [...old, n].sort().join(""),
    );
    show(false);
  }
  function start(i: number, k = 0) {
    setLevel(i);
    advance(k);
    setDots("");
    show(false);
    requestAnimationFrame(() =>
      (k === words[i].length ? next : first).current?.focus(),
    );
  }
  const extra = [...dots].filter((n) => !goal.includes(n)),
    missing = [...goal].filter((n) => !dots.includes(n));
  const message = done
    ? t("Word complete!", "शब्द पूरा हुआ!") + " " + word.toUpperCase()
    : t("Build", "बनाएँ") +
      " " +
      letter +
      " · " +
      t("Raised", "उभरे बिंदु") +
      " " +
      ([...dots].join(", ") || t("none", "कोई नहीं")) +
      (hint
        ? " · " +
          (extra.length
            ? t("Lower ", "हटाएँ ") + extra.join(", ")
            : t("Raise ", "उठाएँ ") + missing.join(", "))
        : "");
  return (
    <section className="exBox dotSpace">
      <div className="exRow">
        <span className="exLabel">
          {t("Word", "शब्द")} {level + 1} / {words.length}
        </span>
        <h2>{t("Dot studio", "बिंदु अभ्यास")}</h2>
      </div>
      <div className="dotTrail" aria-hidden>
        {[...word].map((c, i) => (
          <span
            key={i}
            data-stage={i < step ? "won" : i === step ? "now" : "later"}
          >
            {i < step ? "✓" : ""}
            {c.toUpperCase()}
          </span>
        ))}
      </div>
      <p>
        {t("Spell", "लिखें")} <strong>{word.toUpperCase()}</strong> · {step}/
        {word.length}
      </p>
      {!done && (
        <p>
          {t(
            "Toggle dots by touch or use keys 1–6 inside the pad. Left column 1, 2, 3. Right column 4, 5, 6. Check each letter at your pace.",
            "पैड में बिंदु छुएँ या 1–6 दबाएँ। बाएँ 1, 2, 3 और दाएँ 4, 5, 6 हैं। हर अक्षर अपनी गति से जाँचें।",
          )}
        </p>
      )}
      <details className="dotHelp">
        <summary>
          {t("Playing with a screen reader", "स्क्रीन रीडर से कैसे खेलें")}
        </summary>
        <p>
          {t(
            "Tab through the dots in row order, 1 and 4, 2 and 5, then 3 and 6. Space toggles the focused dot. Pressed means raised. Activate Check letter to hear the next target or a hint. If number keys navigate headings, use Tab and Space instead.",
            "Tab से बिंदुओं पर जाएँ। क्रम है 1 और 4, 2 और 5, फिर 3 और 6। Space से बिंदु उठाएँ या हटाएँ। दबा हुआ बिंदु उठा है। अगला अक्षर या सुझाव सुनने के लिए अक्षर जाँचें चुनें। अगर नंबर दबाने से शीर्षक बदलता है तो Tab और Space इस्तेमाल करें।",
          )}
        </p>
      </details>
      <div className="dotDesk">
        {!done && (
          <div
            className="dotPad"
            role="group"
            aria-label={t("Dot pad", "बिंदु पैड")}
            onKeyDown={(e) => {
              if (
                !e.altKey &&
                !e.ctrlKey &&
                !e.metaKey &&
                !e.repeat &&
                /^[1-6]$/.test(e.key)
              ) {
                e.preventDefault();
                toggle(e.key);
              }
            }}
          >
            {[1, 4, 2, 5, 3, 6].map((n) => (
              <button
                key={n}
                ref={n === 1 ? first : undefined}
                aria-label={t("Dot ", "बिंदु ") + n}
                aria-describedby={n === 1 ? "dot-target" : undefined}
                aria-pressed={dots.includes(String(n))}
                onClick={() => toggle(String(n))}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        <div className="dotGuide">
          <strong id="dot-target" role="status" aria-atomic="true">
            {message}
          </strong>
          <div className="exRow">
            {done ? (
              <button
                className="primary"
                ref={next}
                onClick={() => start((level + 1) % words.length)}
              >
                {level === words.length - 1
                  ? t("Play again", "फिर खेलें")
                  : t("Next word", "अगला शब्द")}
              </button>
            ) : (
              <>
                <button
                  className="primary"
                  onClick={() =>
                    dots === goal ? start(level, step + 1) : show(true)
                  }
                >
                  {t("Check letter", "अक्षर जाँचें")}
                </button>
                <button
                  onClick={() => {
                    setDots("");
                    show(false);
                    first.current?.focus();
                  }}
                >
                  {t("Clear dots", "बिंदु हटाएँ")}
                </button>
              </>
            )}
            <Listen key={message} text={message} />
          </div>
          <Link to="/academy?topic=braille">
            {t("Explore the alphabet", "वर्णमाला सीखें")}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Games() {
  const { t } = useLang(),
    [params, change] = useSearchParams();
  const currentGame = params.get("game") || "";
  const skill = Object.prototype.hasOwnProperty.call(skillTitles,currentGame) ? currentGame as SkillGame : null;
  const studio = currentGame === "dots";
  const echo = currentGame === "echo";
  const memory = currentGame === "memory", signs = currentGame === "signs";
  const instructions: Record<string,[string,string]> = {
    quiz:["Choose the matching letter for each Braille pattern; check feedback and continue.","ब्रेल पैटर्न का अक्षर चुनें, प्रतिक्रिया देखें और आगे बढ़ें।"],
    echo:["Listen or read the word sequence, then recall the words in order. Repeat at your pace.","शब्द क्रम सुनें या पढ़ें, फिर उसी क्रम में दोहराएँ।"],
    dots:["Select the raised dots for the target letter and choose Check letter.","दिए अक्षर के उभरे बिंदु चुनें और जाँचें।"],
    safety:["Read each situation, choose the safest action and review the explanation.","स्थिति पढ़ें, सुरक्षित विकल्प चुनें और कारण देखें।"],
    communication:["Choose a clear, respectful request for each situation and review feedback.","हर स्थिति में स्पष्ट और सम्मानजनक अनुरोध चुनें।"],
    sequence:["Identify the next item in the pattern, then check your answer.","क्रम में अगला विकल्प पहचानें और उत्तर जाँचें।"],
    memory:["Choose two cards. Matching cards stay open. If different, review them and press Continue. Match every pair.","दो कार्ड खोलें। मिलती जोड़ी खुली रहेगी। अलग हों तो आगे बढ़ें। सभी जोड़ियाँ मिलाएँ।"],
    signs:["Show the official clip, observe the sign, choose its meaning, then practise with the linked quizzes.","आधिकारिक वीडियो दिखाएँ, संकेत देखें, अर्थ चुनें और अन्य क्विज़ का अभ्यास करें।"]
  };
  const active = Object.prototype.hasOwnProperty.call(instructions,currentGame) ? currentGame : "quiz";
  const { temporary, data, revision } = usePractice();
  const activities = [
    ["quiz", BookOpen, t("Braille quiz","ब्रेल क्विज़"), t("Read a dot pattern","बिंदुओं से अक्षर पहचानें")],
    ["echo", Headphones, t("Word echo","शब्द दोहराएँ"), t("Recall words in order","शब्द क्रम याद रखें")],
    ["dots", Grid3X3, t("Dot studio","बिंदु अभ्यास"), t("Build Braille letters","ब्रेल अक्षर बनाएँ")],
    ["memory", Layers, t("Memory match","याददाश्त की जोड़ियाँ"), t("Match objects, words and uses","वस्तु, शब्द और काम मिलाएँ")],
    ["signs", Hand, t("Sign language practice","सांकेतिक भाषा अभ्यास"), t("Watch and identify signs","संकेत देखकर पहचानें")],
    ["safety", ShieldCheck, t(...skillTitles.safety), t("Spot online scams","ऑनलाइन धोखा पहचानें")],
    ["communication", MessagesSquare, t(...skillTitles.communication), t("Practise asking for help","मदद माँगना सीखें")],
    ["sequence", Shapes, t(...skillTitles.sequence), t("Find what comes next","अगला विकल्प खोजें")],
  ] as const;
  return (
    <>
      <h2>{t("Choose a practice activity", "अभ्यास चुनें")}</h2>
      <div className="game-picker" role="group" aria-label={t("Games", "खेल")}>
        {activities.map(([id,Icon,title,goal])=>
          <div className="activityChoice" key={id}>
          <button aria-describedby={"goal-"+id} aria-pressed={active===id}
            onClick={()=>{change(id==="quiz"?{}:{game:id}); requestAnimationFrame(()=>document.getElementById("play-guide")?.focus());}}>
            <Icon size={24} aria-hidden />
            <strong>{title}</strong>
          </button>
          <small id={"goal-"+id}>{goal}</small>
          </div>)}
      </div>
      <section className="game-instructions" id="play-guide" tabIndex={-1} aria-labelledby="play-guide-title" aria-describedby="play-guide-text">
        <h3 id="play-guide-title">{t("How to play","कैसे खेलें")}</h3>
        <p id="play-guide-text">{t(...(instructions[active] ?? instructions.quiz))}</p>
      </section>
      {memory ? <MemoryMatch/> : signs ? <SignPractice/> : skill ? <SkillGames game={skill} key={skill}/> : studio ? (
        <DotStudio />
      ) : (
        <>
          <p>
            {revision
              ? t("Account progress", "खाते की प्रगति")
              : temporary
                ? t("Progress is temporary.", "प्रगति अस्थायी है।")
                : t("In this browser", "इस ब्राउज़र में")}{" "}
            ·{" "}
            {echo
              ? t("Highest level cleared", "सबसे ऊँचा पूरा स्तर") +
                " " +
                data.level +
                "/5"
              : t("Best score", "सर्वश्रेष्ठ अंक") +
                " " +
                (data.best === null ? "—" : data.best + "/5")}
          </p>
          {echo ? <Echo /> : <Quiz />}
        </>
      )}

      <Link to="/dashboard">
        {t("View practice progress", "अभ्यास की प्रगति देखें")}
      </Link>
    </>
  );
}

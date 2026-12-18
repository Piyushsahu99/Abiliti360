import { usePractice, savePractice } from "./Progress";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PlayCircle, ExternalLink, RotateCcw } from "lucide-react";
import { useLang } from "../language";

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
            aria-pressed={braille === b}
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
      </div>
      {braille ? (
        <Braille />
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
      <div className="exRow">
        {q.options.map((letter, i) => (
          <button
            key={i}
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
      <strong role="status">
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
        <div className="exRow">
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
export function Games() {
  const { t } = useLang(),
    [params, change] = useSearchParams();
  const echo = params.get("game") === "echo";
  const { temporary, data, revision } = usePractice();
  function switchTo(e: boolean) {
    change(e ? { game: "echo" } : {});
  }
  return (
    <>
      <div className="exRow">
        <button aria-pressed={!echo} onClick={() => switchTo(false)}>
          {t("Braille quiz", "ब्रेल क्विज़")}
        </button>
        <button aria-pressed={echo} onClick={() => switchTo(true)}>
          {t("Word echo", "शब्द दोहराएँ")}
        </button>
      </div>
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
      <Link to="/dashboard">
        {t("View practice progress", "अभ्यास की प्रगति देखें")}
      </Link>
    </>
  );
}

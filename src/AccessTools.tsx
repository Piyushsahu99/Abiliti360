import { useCopy } from "./copy";
import { useLang } from "./language";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Accessibility,
  ArrowUpRight,
  Ear,
  HandHeart,
  Languages,
  Maximize2,
  MessagesSquare,
  PenLine,
  Square,
  Volume2,
} from "lucide-react";
import { Dialog } from "./Dialog";
import "./discovery/local.css";
import "./discovery/discovery.css";
import "./accessTools.css";

const phrases = [
  [PenLine, "Please write it down.", "कृपया लिखकर बताइए।"],
  [
    Accessibility,
    "Where is the accessible entrance?",
    "बिना सीढ़ियों वाला प्रवेश द्वार कहाँ है?",
  ],
  [Ear, "Please face me when you speak.", "कृपया मेरी ओर देखकर बात कीजिए।"],
  [HandHeart, "Please ask before helping me.", "मदद करने से पहले कृपया मुझसे पूछिए।"],
  [MessagesSquare, "I need a little more time.", "मुझे थोड़ा और समय चाहिए।"],
  [Languages, "Can we speak in Hindi?", "क्या हम हिंदी में बात कर सकते हैं?"],
] as const;

export default function AccessTools() {
  const copy = useCopy();

  const { hi, t } = useLang();
  const [hindi, select] = useState(hi),
    [text, write] = useState(""),
    [card, display] = useState(""),
    [voices, load] = useState<SpeechSynthesisVoice[]>([]),
    [rate, speed] = useState(1),
    [status, say] = useState(""),
    [playing, play] = useState(false);
  const session = useRef(0);
  const engine = window.speechSynthesis;
  const lang = hindi ? "hi-IN" : "en-IN";
  const voice =
    voices.find(
      (v) => v.lang.toLowerCase().replace("_", "-") === lang.toLowerCase(),
    ) ||
    voices.find(
      (v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang.slice(0, 2),
    );
  useEffect(() => {
    if (!engine) return;
    const refresh = () =>
      load(engine.getVoices().filter((v) => v.localService));
    refresh();
    engine.addEventListener("voiceschanged", refresh);
    return () => {
      session.current++;
      engine.removeEventListener("voiceschanged", refresh);
      engine.cancel();
    };
  }, [engine]);
  function stop() {
    session.current++;
    engine?.cancel();
    play(false);
    say("");
  }
  function read() {
    if (!voice || !text.trim()) return;
    stop();
    const run = session.current;
    const parts =
      text.trim().match(/[\s\S]{1,150}(?:\s+|$)|[\s\S]{1,150}/gu) || [];
    function next() {
      if (run !== session.current) return;
      const part = parts.shift();
      if (!part) {
        play(false);
        say("Finished reading.");
        return;
      }
      try {
        const utterance = new SpeechSynthesisUtterance(part);
        utterance.voice = voice!;
        utterance.lang = voice!.lang;
        utterance.rate = rate;
        utterance.onend = next;
        utterance.onerror = failed;
        engine.speak(utterance);
      } catch {
        failed();
      }
    }
    function failed() {
      if (run === session.current) {
        stop();
        say("Could not play audio. Try large text instead.");
      }
    }
    play(true);
    say("Reading aloud…");
    next();
  }
  return (
    <div className="local discover accessKit">
      <section className="localHero">
        <div>
          <Link to="/settings">
            {t("Reading settings", "पढ़ने की सेटिंग्स")} <ArrowUpRight size={17} />
          </Link>
          <h1>{t("Accessibility Tools", "सुगम्यता के साधन")}</h1>
          <p>
            {t(
              "Show a message in large print or listen to text with a voice installed on your device.",
              "बड़े अक्षरों में संदेश दिखाएँ या डिवाइस की आवाज़ में टेक्स्ट सुनें।",
            )}
          </p>
        </div>
        <div className="localGraphic" aria-hidden>
          <MessagesSquare />
        </div>
      </section>
      <div
        className="kitLang"
        role="group"
        aria-label="Message and voice language"
      >
        {["English", "हिन्दी"].map((label, i) => (
          <button
            key={label}
            lang={i ? "hi" : "en"}
            aria-pressed={hindi === !!i}
            className={hindi === !!i ? "primary" : "secondary"}
            onClick={() => {
              stop();
              select(!!i);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <a className="readerJump" href="#reader">
        {t("Jump to text reader \u2193", "टेक्स्ट रीडर पर जाएँ ↓")}
      </a>
      <div className="kitPanels">
        <section>
          <h2>{t("Quick messages", "त्वरित संदेश")}</h2>
          <p>
            {t(
              "Choose a phrase to show it to someone.",
              "सामने वाले को दिखाने के लिए संदेश चुनें।",
            )}
          </p>
          <div className="phrases">
            {phrases.map(([Icon, en, hi]) => (
              <button
                lang={lang}
                key={en}
                onClick={() => {
                  stop();
                  display(hindi ? hi : en);
                }}
              >
                <Icon aria-hidden size={24} />
                {hindi ? hi : en}
              </button>
            ))}
          </div>
        </section>
        <section className="localBox">
          <h2 id="reader" tabIndex={-1}>
            {t("Text reader", "टेक्स्ट रीडर")}
          </h2>
          <label>
            {t("Type or paste text", "लिखें या पेस्ट करें")}
            <textarea
              lang={lang}
              value={text}
              autoComplete="off"
              spellCheck={false}
              rows={5}
              maxLength={3000}
              onChange={(e) => {
                stop();
                write(e.target.value);
              }}
            />
          </label>
          <div className="kitLine">
            <span>{text.length} / 3,000</span>
            <button
              className="secondary"
              disabled={!text}
              onClick={() => {
                stop();
                write("");
              }}
            >
              {t("Clear text", "हटाएँ")}
            </button>
          </div>
          {voice ? (
            <label>
              {t("Reading speed", "पढ़ने की गति")}
              <select
                value={rate}
                onChange={(e) => {
                  stop();
                  speed(Number(e.target.value));
                }}
              >
                <option value={0.75}>{t("Slow", "धीमी")}</option>
                <option value={1}>{t("Normal", "सामान्य")}</option>
                <option value={1.25}>{t("Fast", "तेज़")}</option>
              </select>
            </label>
          ) : (
            <p>
              {copy("No local")} {hindi ? "Hindi" : "English"}{" "}
              {copy("voice available. You can still show large text.")}
            </p>
          )}
          <div className="kitLang">
            {voice && (
              <button
                className="primary"
                disabled={!text.trim()}
                onClick={playing ? stop : read}
              >
                {playing ? (
                  <>
                    <Square size={16} />
                    {t("Stop reading", "रोकें")}
                  </>
                ) : (
                  <>
                    <Volume2 size={18} />
                    {t("Read aloud", "सुनें")}
                  </>
                )}
              </button>
            )}
            <button
              className="secondary"
              disabled={!text.trim()}
              onClick={() => {
                stop();
                display(text.trim());
              }}
            >
              <Maximize2 size={17} />
              {t("Show large text", "बड़े अक्षरों में दिखाएँ")}
            </button>
          </div>
          <p role="status">{status}</p>
          <p>
            {t(
              "Abiliti360 does not save or upload your text. Changing the language changes the phrases and voice. It does not translate your text.",
              "आपका टेक्स्ट सहेजा या अपलोड नहीं होता। भाषा बदलने से संदेश और आवाज़ बदलते हैं। टेक्स्ट का अनुवाद नहीं होता।",
            )}
          </p>
        </section>
      </div>
      {card && (
        <Dialog title="Message" close={() => display("")}>
          <p className="bigMessage" dir="auto" lang={lang}>
            {card}
          </p>
          <button className="primary" onClick={() => display("")}>
            {t("Done", "बंद करें")}
          </button>
        </Dialog>
      )}
    </div>
  );
}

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
  const [hindi, select] = useState(false),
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
            Reading settings <ArrowUpRight size={17} />
          </Link>
          <h1>Accessibility Tools</h1>
          <p>
            Show a message in large print or listen to text with a voice
            installed on your device.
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
        Jump to text reader ↓
      </a>
      <div className="kitPanels">
        <section>
          <h2>Quick messages</h2>
          <p>Choose a phrase to show it to someone.</p>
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
            Text reader
          </h2>
          <label>
            Type or paste text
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
              Clear text
            </button>
          </div>
          {voice ? (
            <label>
              Reading speed
              <select
                value={rate}
                onChange={(e) => {
                  stop();
                  speed(Number(e.target.value));
                }}
              >
                <option value={0.75}>Slow</option>
                <option value={1}>Normal</option>
                <option value={1.25}>Fast</option>
              </select>
            </label>
          ) : (
            <p>
              No local {hindi ? "Hindi" : "English"} voice available. You can
              still show large text.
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
                    Stop reading
                  </>
                ) : (
                  <>
                    <Volume2 size={18} />
                    Read aloud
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
              Show large text
            </button>
          </div>
          <p role="status">{status}</p>
          <p>
            Abiliti360 does not save or upload your text. Changing the language
            changes the phrases and voice. It does not translate your text.
          </p>
        </section>
      </div>
      {card && (
        <Dialog title="Message" close={() => display("")}>
          <p className="bigMessage" dir="auto" lang={lang}>
            {card}
          </p>
          <button className="primary" onClick={() => display("")}>
            Done
          </button>
        </Dialog>
      )}
    </div>
  );
}

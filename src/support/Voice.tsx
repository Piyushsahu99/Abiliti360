import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { Profile } from "../auth/profile";
type Recognition = {
  lang: string;
  start: () => void;
  abort: () => void;
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
};
type Engine = new () => Recognition;
const browser = window as Window & {
  SpeechRecognition?: Engine;
  webkitSpeechRecognition?: Engine;
};
const Engine = browser.SpeechRecognition || browser.webkitSpeechRecognition;
const readable =
  "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
export function Voice({
  hi,
  answer,
  request,
  onQuery,
  onLanguage,
}: {
  hi: boolean;
  answer: string;
  request: number;
  onQuery: (s: string) => void;
  onLanguage: (v: boolean) => void;
}) {
  const t = (a: string, b: string) => (hi ? b : a);
  const [profile, set] = useState<Profile | null>(null);
  const [message, say] = useState(""),
    [listening, listen] = useState(false),
    [speaking, speak] = useState(false);
  const session = useRef<Recognition | null>(null),
    speech = useRef<SpeechSynthesisUtterance | null>(null),
    voiceQuery = useRef(false);
  const lang = hi ? "hi-IN" : "en-IN";
  function stop() {
    const rec = session.current;
    session.current = null;
    rec?.abort();
    if (speech.current) {
      speech.current = null;
      window.speechSynthesis.cancel();
    }
    listen(false);
    speak(false);
  }
  useEffect(() => {
    let live = true;
    if (import.meta.env.VITE_COGNITO_POOL_ID)
      import("../auth/client")
        .then(async (auth) => {
          const p = (await auth.current())?.profile;
          if (!live || !p) return;
          set(p);
          if (p.voiceLanguage && p.voiceLanguage !== "auto")
            onLanguage(p.voiceLanguage === "hi");
        })
        .catch(() => {});
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") stop();
    }
    window.addEventListener("keydown", escape);
    return () => {
      live = false;
      window.removeEventListener("keydown", escape);
      stop();
    };
  }, []);
  function read() {
    stop();
    if (!readable || !answer) return;
    const item = new SpeechSynthesisUtterance(answer);
    item.lang = lang;
    item.rate =
      profile?.voiceRate === "slow"
        ? 0.75
        : profile?.voiceRate === "fast"
          ? 1.25
          : 1;
    speech.current = item;
    item.onend = () => {
      if (speech.current === item) {
        speech.current = null;
        speak(false);
      }
    };
    item.onerror = () => {
      if (speech.current === item) {
        speech.current = null;
        speak(false);
        say(
          t(
            "Audio unavailable. Use your screen reader.",
            "आवाज़ उपलब्ध नहीं। स्क्रीन रीडर इस्तेमाल करें।",
          ),
        );
      }
    };
    say("");
    speak(true);
    window.speechSynthesis.speak(item);
  }
  useEffect(() => {
    if (request && (voiceQuery.current || profile?.autoRead)) read();
    else if (request) {
      stop();
      say("");
    }
    voiceQuery.current = false;
  }, [request]);
  useEffect(() => {
    stop();
    say("");
  }, [hi]);
  useEffect(() => {
    if (!answer && speech.current) stop();
  }, [answer]);
  function start() {
    stop();
    say("");
    if (!Engine) return;
    try {
      const rec = new Engine();
      session.current = rec;
      rec.lang = lang;
      rec.onresult = (e) => {
        if (session.current !== rec) return;
        const value = e.results[0]?.[0]?.transcript.trim().slice(0, 360);
        stop();
        if (value) {
          voiceQuery.current = true;
          onQuery(value);
        } else
          say(
            t(
              "No words detected. Try again.",
              "कुछ सुनाई नहीं दिया। फिर कोशिश करें।",
            ),
          );
      };
      rec.onerror = (e) => {
        if (session.current !== rec) return;
        stop();
        say(
          e.error === "not-allowed"
            ? t(
                "Microphone blocked. Allow access or type below.",
                "माइक की अनुमति दें या नीचे लिखें।",
              )
            : t(
                "Could not hear you. Try again or type below.",
                "आवाज़ नहीं मिली। फिर कोशिश करें या लिखें।",
              ),
        );
      };
      rec.onend = () => {
        if (session.current === rec) {
          session.current = null;
          listen(false);
        }
      };
      listen(true);
      rec.start();
    } catch {
      stop();
      say(t("Microphone unavailable. Type below.", "माइक उपलब्ध नहीं। नीचे लिखें।"));
    }
  }
  return (
    <div className="voicePanel">
      <div className="actions">
        {Engine ? (
          <button
            className="primary"
            type="button"
            aria-describedby="voicePrivacy"
            onClick={listening ? stop : start}
          >
            {listening ? <Square size={18} /> : <Mic size={19} />}
            {listening
              ? t("Stop listening", "सुनना बंद करें")
              : t("Ask by voice", "बोलकर पूछें")}
          </button>
        ) : (
          <p>
            {t(
              "Voice input unavailable in this browser. Type below or use keyboard dictation.",
              "इस ब्राउज़र में माइक सुविधा नहीं है। नीचे टाइप करें या कीबोर्ड से बोलें।",
            )}
          </p>
        )}
        {readable && answer && (
          <button
            className="secondary"
            type="button"
            onClick={speaking ? stop : read}
          >
            <Volume2 size={19} />
            {speaking
              ? t("Stop reading", "पढ़ना रोकें")
              : t("Read answer aloud", "जवाब सुनें")}
          </button>
        )}
      </div>
      <p id="voicePrivacy">
        {t(
          "Tap once and ask about an Abiliti360 service. Your browser may process speech online. Never speak ID numbers. Press Escape to stop.",
          "एक बार दबाकर Abiliti360 की सेवाओं के बारे में पूछें। ब्राउज़र आवाज़ ऑनलाइन प्रोसेस कर सकता है। पहचान नंबर न बोलें। रोकने के लिए Escape दबाएँ।",
        )}
      </p>
      <p role="status">
        {listening
          ? t("Listening…", "सुन रहे हैं…")
          : speaking
            ? t("Reading aloud…", "जवाब सुना रहे हैं…")
            : message}
      </p>
      <Link to="/account">
        {t("Customize voice in your profile", "प्रोफ़ाइल में आवाज़ की सेटिंग बदलें")}
      </Link>
    </div>
  );
}

import { flushSync } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { useLang } from "../language";
import { Engine, type Recognition } from "../support/recognition";

function cleanQuery(value: string) {
  return value.replace(/[.,!?।]+/gu, " ").split(/\s+/u)
    .filter(word => !/^(please|find|show|me|in|near|for|rent|मुझे|में|के|लिए|चाहिए|दिखाओ|खोजो|किराये|पर)$/iu.test(word))
    .join(" ").trim().slice(0, 120);
}

export function VoiceSearch({ inputId, query, apply }: {inputId: string; query: string; apply: (text: string) => void}) {
  const {hi, t} = useLang();
  const [listening, setListening] = useState(false);
  const [message, say] = useState("");
  const active = useRef<Recognition | null>(null);
  const timer = useRef<number | undefined>(undefined);

  function release() {
    const rec = active.current;
    active.current = null;
    window.clearTimeout(timer.current);
    try { rec?.abort(); } catch { /* Already stopped. */ }
  }
  function stop(text: string) {
    release();
    setListening(false);
    say(text);
  }
  useEffect(() => {
    const hide = () => { if (active.current && document.hidden) stop(""); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && active.current) stop(""); };
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("keydown", escape); document.removeEventListener("visibilitychange", hide); release(); };
  }, []);
  useEffect(() => {
    if (active.current) stop("");
    else say("");
  }, [query, hi]);

  function listen() {
    if (active.current) return stop(t("Voice search stopped.", "आवाज़ से खोज बंद है।"));
    if (!Engine || document.hidden) return;
    const retry = t("No clear search heard. Try again or type.", "आवाज़ स्पष्ट नहीं मिली। फिर बोलें या टाइप करें।");
    try {
      const rec = new Engine();
      active.current = rec;
      rec.lang = hi ? "hi-IN" : "en-IN";
      rec.onresult = event => {
        if (rec !== active.current || document.hidden) return;
        const results = Array.from(event.results);
        if (results.some(r => r.isFinal === false)) return;
        const text = cleanQuery(results.map(r => r[0]?.transcript || "").join(" "));
        stop(text ? "" : retry);
        if (text) {
          // Commit the controlled value before screen readers announce the focused field.
          flushSync(() => apply(text));
          document.getElementById(inputId)?.focus();
        }
      };
      rec.onend = () => { if (active.current === rec) stop(retry); };
      rec.onerror = e => {
        if (rec !== active.current) return;
        stop(e.error === "not-allowed" || e.error === "service-not-allowed"
          ? t("Microphone access denied. Type your search instead.", "माइक की अनुमति नहीं मिली। टाइप करके खोजें।")
          : retry);
      };
      setListening(true);
      say(t("Listening for an item or city…", "उपकरण या शहर का नाम बोलें…"));
      timer.current = window.setTimeout(() => stop(retry), 15000);
      rec.start();
    } catch { stop(retry); }
  }
  return <div className="eq-voice">
    {Engine ? <>
      <p id="equipment-voice-info">{t("Say an item or city. Your browser may send audio to its speech service. Avoid private details.", "उपकरण या शहर का नाम बोलें। ब्राउज़र आवाज़ अपनी सेवा को भेज सकता है। निजी जानकारी न बोलें।")}</p>
      <button type="button" className="secondary" aria-describedby="equipment-voice-info" onClick={listen}>
        {listening ? <Square size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
        {listening ? t("Stop voice search", "खोज रोकें") : t("Search by voice", "बोलकर खोजें")}
      </button>
    </> : <p>{t("Voice search unavailable. Type or use keyboard dictation.", "बोलकर खोज उपलब्ध नहीं है। टाइप करें या कीबोर्ड का माइक इस्तेमाल करें।")}</p>}
    <span role="status" aria-atomic="true">{message}</span>
  </div>;
}

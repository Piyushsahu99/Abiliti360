import { greeting, isGreeting } from "./aviGreeting";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { Avi, type AviMood } from "./Avi";
import { voiceRoute } from "./voiceRoutes";
import { Link, useNavigate } from "react-router-dom";
import type { Profile } from "../auth/profile";
import { Engine, type Recognition } from "./recognition";
const readable =
  "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
export function Voice({
  hi,
  answer,
  request,
  onQuery,
  onLanguage,
  busy = false,
  conversation = false,
  aviMood = "welcome",
}: {
  hi: boolean;
  answer: string;
  request: number;
  onQuery: (s: string) => void;
  onLanguage: (v: boolean) => void;
  busy?: boolean;
  conversation?: boolean;
  aviMood?: AviMood;
}) {
  const t = (a: string, b: string) => (hi ? b : a);
  const navigate = useNavigate();
  const [continuous, setContinuous] = useState(false);
  const loop = useRef(false);
  const restart = useRef<number | undefined>(undefined);
  function endLoop() {
    window.clearTimeout(restart.current);
    loop.current = false;
    setContinuous(false);
  }
  const panel = useRef<HTMLDivElement>(null);
  const pulse = useRef(-1000);
  const [away, dock] = useState(typeof IntersectionObserver !== "undefined");
  const [defaultMotion, setDefaultMotion] = useState(false);
  const [motionChoice, setMotionChoice] = useState<boolean>();
  const motion = motionChoice ?? defaultMotion;
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const network = (navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean; effectiveType?: string };
    }).connection;
    let lastReduced = reduced.matches;
    let lastAppReduced = document.documentElement.dataset.motion === "Reduced";
    function preferences() {
      const appReduced = document.documentElement.dataset.motion === "Reduced";
      // A new accessibility restriction stops playback. Connection changes and
      // unrelated updates never undo the visitor's explicit choice.
      if ((!lastReduced && reduced.matches) || (!lastAppReduced && appReduced))
        setMotionChoice((prior) => prior === false ? false : undefined);
      lastReduced = reduced.matches;
      lastAppReduced = appReduced;
      setDefaultMotion(!reduced.matches && !appReduced
        && !network?.saveData && !["slow-2g", "2g"].includes(network?.effectiveType || ""));
    }
    const visibility = () => setHidden(document.hidden);
    const observer = new MutationObserver(preferences);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    reduced.addEventListener("change", preferences);
    network?.addEventListener("change", preferences);
    document.addEventListener("visibilitychange", visibility);
    preferences();
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", preferences);
      network?.removeEventListener("change", preferences);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const [check, setCheck] = useState<
    "idle" | "listen" | "play" | "confirm" | "ok" | "quiet"
  >("idle");
  const skipPlayback = useRef(false);
  const pending = useRef(false);
  const checking = check === "listen" || check === "play";
  const [intro, introduce] = useState(false);
  const [auto, setAuto] = useState<boolean>();
  const welcomeText = greeting(hi);
  useEffect(() => {
    if (!panel.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) =>
      dock(!entry.isIntersecting),
    );
    observer.observe(panel.current);
    return () => observer.disconnect();
  }, []);
  const [profile, set] = useState<Profile | null>(null);
  const [message, say] = useState(""),
    [listening, listen] = useState(false),
    [speaking, speak] = useState(false);
  const session = useRef<Recognition | null>(null),
    speech = useRef<SpeechSynthesisUtterance | null>(null),
    voiceQuery = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const chosen = useRef(false);
  const [finishing, finish] = useState(false);
  const lang = hi ? "hi-IN" : "en-IN";
  function stop(keepLoop = false) {
    if (!keepLoop) endLoop();
    setCheck("idle");
    const rec = session.current;
    session.current = null;
    window.clearTimeout(timer.current);
    finish(false);
    try {
      rec?.abort();
    } catch {}

    if (speech.current) {
      speech.current = null;
      window.speechSynthesis.cancel();
    }
    listen(false);
    speak(false);
    introduce(false);
  }
  useEffect(() => {
    let live = true;
    if (import.meta.env.VITE_COGNITO_POOL_ID)
      import("../auth/client")
        .then(async (auth) => {
          const p = (await auth.current())?.profile;
          if (!live || !p) return;
          set(p);
          if (!chosen.current && p.voiceLanguage && p.voiceLanguage !== "auto")
            onLanguage(p.voiceLanguage === "hi");
        })
        .catch(() => {});
    function hidden() {
      if (document.hidden) {
        stop();
        voiceQuery.current = false;
        skipPlayback.current = pending.current;
      }
    }
    document.addEventListener("visibilitychange", hidden);
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        stop();
        voiceQuery.current = false;
        skipPlayback.current = pending.current;
        say("");
      }
    }
    window.addEventListener("keydown", escape);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("keydown", escape);
      stop();
    };
  }, []);
  function read(welcome = false, test = false) {
    stop(!welcome && loop.current);
    const content = test
      ? t("Hello! Avi can hear you.", "नमस्ते! अवि ने आपकी आवाज़ सुनी।")
      : welcome
        ? welcomeText
        : answer;
    if (test) setCheck("play");
    if (!readable || !content) return;
    introduce(welcome);
    chosen.current = true;
    const parts: string[] = [];
    for (const word of content.trim().split(/\s+/)) {
      if (!parts.length || parts[parts.length - 1].length + word.length > 155)
        parts.push(word);
      else parts[parts.length - 1] += " " + word;
    }
    function next() {
      const text = parts.shift();
      if (!text) {
        speech.current = null;
        speak(false);
        introduce(false);
        if (test) setCheck("confirm");
        if (loop.current)
          restart.current = window.setTimeout(() => {
            if (loop.current && !document.hidden) start(true);
          }, 500);
        return;
      }
      const item = new SpeechSynthesisUtterance(text);
      const synth = window.speechSynthesis;
      const voices = synth.getVoices?.() || [];
      const voice =
        voices.find(
          (v) => v.lang.toLowerCase().replace("_", "-") === lang.toLowerCase(),
        ) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
      if (voice) item.voice = voice;
      item.lang = voice?.lang || lang;
      item.rate =
        profile?.voiceRate === "slow"
          ? 0.75
          : profile?.voiceRate === "fast"
            ? 1.25
            : 1;
      speech.current = item;
      item.onboundary = item.onstart = () => {
        if (speech.current === item) pulse.current = performance.now();
      };
      item.onend = () => {
        if (speech.current === item) {
          window.clearTimeout(timer.current);
          next();
        }
      };
      const failed = () => {
        if (speech.current === item) {
          speech.current = null;
          endLoop();
          setCheck("idle");
          speak(false);
          introduce(false);
          say(
            t(
              "Audio unavailable. Use your screen reader.",
              "आवाज़ उपलब्ध नहीं। स्क्रीन रीडर इस्तेमाल करें।",
            ),
          );
        }
      };
      item.onerror = failed;
      timer.current = window.setTimeout(() => {
        if (speech.current === item) {
          failed();
          synth.cancel();
        }
      }, 35000);
      try {
        if (synth.paused) synth.resume();
        synth.speak(item);
      } catch {
        failed();
      }
    }
    say("");
    speak(true);
    next();
  }
  useEffect(() => {
    if (
      request &&
      !document.hidden &&
      !skipPlayback.current &&
      (voiceQuery.current || (auto ?? profile?.autoRead))
    )
      read();
    else if (request) {
      stop();
      say("");
    }
    voiceQuery.current = false;
    skipPlayback.current = false;
  }, [request]);
  useEffect(() => {
    stop();
    say("");
  }, [hi]);
  useEffect(() => {
    if (speech.current && !intro && !answer && check !== "play") stop();
  }, [answer]);
  function timeout(rec: Recognition, ms: number) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (session.current === rec) {
        stop();
        say(
          t(
            "No response from speech input. Try keyboard dictation or type below.",
            "माइक से जवाब नहीं मिला। कीबोर्ड का माइक इस्तेमाल करें या नीचे लिखें।",
          ),
        );
      }
    }, ms);
  }
  function submitVoice() {
    const rec = session.current;
    if (!rec || finishing) return;
    finish(true);
    timeout(rec, 6500);
    try {
      rec.stop();
    } catch {
      stop();
      say(t("Please try again.", "फिर कोशिश करें।"));
    }
  }
  function start(again = false, test = false) {
    if (document.hidden) {
      stop();
      return;
    }
    chosen.current = true;
    stop(again);
    skipPlayback.current = false;
    if (test) setCheck("listen");
    say("");
    if (!Engine) return;
    try {
      const rec = new Engine();
      session.current = rec;
      rec.lang = lang;
      rec.onresult = (e) => {
        if (session.current !== rec) return;
        const results = Array.from(e.results);
        if (results.some((r) => r.isFinal === false)) return;
        const value = results
          .map((r) => r[0]?.transcript || "")
          .join(" ")
          .trim()
          .slice(0, 360);
        if (
          /^(stop|stop listening|stop avi|बस|रुको|बंद करो)[.!?।]*$/i.test(value)
        ) {
          stop();
          return;
        }
        if (test) {
          stop();
          if (!isGreeting(value))
            say(
              t(
                "Speech detected. Try saying just “Hello”.",
                "आवाज़ मिली। सिर्फ़ “नमस्ते” बोलकर फिर कोशिश करें।",
              ),
            );
          else if (readable) read(false, true);
          else
            say(
              t(
                "Microphone worked. This browser cannot read aloud.",
                "माइक काम कर रहा है। इस ब्राउज़र में आवाज़ सुनाना उपलब्ध नहीं है।",
              ),
            );
          return;
        }
        const route = voiceRoute(value);
        if (route) {
          stop();
          navigate(route);
          return;
        }
        stop(Boolean(value) && loop.current);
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
          e.error === "network"
            ? t(
                "Speech service offline. Check your connection or use keyboard dictation.",
                "वॉइस सेवा उपलब्ध नहीं है। इंटरनेट जाँचें या कीबोर्ड के माइक से बोलें।",
              )
            : e.error === "audio-capture"
              ? t(
                  "No microphone available. Check your input device.",
                  "माइक नहीं मिला। अपना डिवाइस जाँचें।",
                )
              : e.error === "not-allowed" || e.error === "service-not-allowed"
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
          stop();
          say(
            t(
              "No words detected. Try again.",
              "कुछ सुनाई नहीं दिया। फिर कोशिश करें।",
            ),
          );
        }
      };
      listen(true);
      timeout(rec, 25000);
      rec.start();
    } catch {
      stop();
      say(t("Microphone unavailable. Type below.", "माइक उपलब्ध नहीं। नीचे लिखें।"));
    }
  }
  useEffect(() => {
    pending.current = busy;
    if (busy) {
      skipPlayback.current = false;
      if (!voiceQuery.current) stop();
      say("");
    }
  }, [busy]);
  const mood = check === "ok" ? "happy" : check === "quiet" || message ? "care" : aviMood;
  const pose =
    finishing || busy
      ? "thinking"
      : listening
        ? "listening"
        : speaking
          ? "speaking"
          : "ready";
  return (
    <div className="voicePanel aviPanel">
      <div className="aviScene" ref={panel}>
        <Avi paused={!motion || failed} mood={mood} pose={pose} pulse={pulse} />
        {motion && !failed && !hidden && !away && pose === "ready" && mood === "welcome" && (
          <AviMotion onFailure={() => setFailed(true)} />
        )}
        <span aria-hidden="true">{t("Avi", "अवि")}</span>
      </div>
      <div className="aviControls">
        <div className="aviTop">
          <strong>{t("Talk to Avi", "अवि से बात करें")}</strong>
          {!busy &&
            !continuous &&
            readable &&
            (!speaking || intro) &&
            !listening && (
              <button
                type="button"
                className="secondary"
                onClick={intro ? () => stop() : () => read(true)}
              >
                <Volume2 size={17} />
                {intro
                  ? t("Stop reading", "पढ़ना रोकें")
                  : t("Meet Avi", "अवि से मिलें")}
              </button>
            )}
        </div>
        {intro && <p>{welcomeText}</p>}
        <div className="aviMotionControls">
          <button type="button" className="secondary" onClick={() => {
            setMotionChoice(failed || !motion);
            setFailed(false);
          }}>
            {failed ? t("Retry Avi animation", "अवि का एनिमेशन फिर चलाएँ")
              : motion ? t("Pause Avi animation", "अवि का एनिमेशन रोकें")
              : t("Play Avi animation", "अवि का एनिमेशन चलाएँ")}
          </button>
          {failed && <p role="status">{t("Animation unavailable. You can still ask Avi.", "एनिमेशन नहीं चला। आप फिर भी अवि से पूछ सकते हैं।")}</p>}
        </div>
        <div className="actions">
          {checking ? (
            <button type="button" onClick={() => stop()}>
              {t("Cancel check", "जाँच रोकें")}
            </button>
          ) : Engine ? (
            <button
              className="primary"
              type="button"
              aria-describedby="voicePrivacy"
              aria-disabled={finishing}
              disabled={busy || (continuous && !listening)}
              onClick={listening ? submitVoice : () => start()}
            >
              {listening ? <Square size={18} /> : <Mic size={19} />}
              {finishing
                ? t("Processing speech…", "आवाज़ समझ रहे हैं…")
                : listening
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
          {!checking && listening && (
            <button type="button" onClick={() => stop()}>
              {t("Cancel voice", "रद्द करें")}
            </button>
          )}
          {!busy && !checking && readable && answer && !intro && (
            <button
              className="secondary"
              type="button"
              onClick={speaking ? () => stop() : () => read()}
            >
              <Volume2 size={19} />
              {speaking
                ? t("Stop reading", "पढ़ना रोकें")
                : t("Read answer aloud", "जवाब सुनें")}
            </button>
          )}
        </div>
        {readable && (
          <label className="aviAuto">
            <input
              type="checkbox"
              checked={auto ?? profile?.autoRead ?? false}
              onChange={(e) => setAuto(e.target.checked)}
            />
            {t("Read typed replies aloud", "लिखे सवालों के जवाब सुनाएँ")}
          </label>
        )}
        {conversation && Engine && readable && (
          <>
            <button
              type="button"
              className="secondary"
              disabled={!continuous && (busy || listening || speaking)}
              aria-pressed={continuous}
              onClick={() => {
                if (loop.current) {
                  stop();
                  skipPlayback.current = busy;
                  voiceQuery.current = false;
                  return;
                }
                loop.current = true;
                setContinuous(true);
                start(true);
              }}
            >
              {continuous
                ? t("End hands-free", "हैंड्स-फ़्री बंद करें")
                : t("Start hands-free", "हैंड्स-फ़्री शुरू करें")}
            </button>
            <p>
              {t(
                "Hands-free turns the mic back on after each spoken answer. Say “stop” or press Escape to end.",
                "हर जवाब के बाद माइक फिर चालू होगा। बंद करने के लिए “रुको” कहें या Escape दबाएँ।",
              )}
            </p>
          </>
        )}
        {Engine && (
          <details
            className="aviCheck"
            onToggle={(e) => {
              if (!e.currentTarget.open && checking) stop();
            }}
          >
            <summary>{t("Check mic & speaker", "माइक और स्पीकर जाँचें")}</summary>
            <p>
              {t(
                "Start the check and say “Hello”. Your browser may process speech online. This check stays out of chat and Gemini.",
                "जाँच शुरू करके “नमस्ते” बोलें। ब्राउज़र आवाज़ ऑनलाइन प्रोसेस कर सकता है। जाँच की बात चैट या Gemini में नहीं जाएगी।",
              )}
            </p>
            <div role="status">
              {check === "listen" &&
                t("Listening for “Hello”…", "“नमस्ते” सुन रहा हूँ…")}
              {check === "play" &&
                t(
                  "Mic detected speech. Playing a sample…",
                  "माइक ने आवाज़ पकड़ी। नमूना सुनें…",
                )}
              {check === "confirm" &&
                t("Did you hear Avi?", "क्या आपने अवि की आवाज़ सुनी?")}
              {check === "ok" &&
                t(
                  "Mic and speaker check complete.",
                  "माइक और स्पीकर की जाँच पूरी हुई।",
                )}
              {check === "quiet" &&
                t(
                  "Mic worked. Check media volume, connected headphones and installed speech voices, then retry.",
                  "माइक सही है। मीडिया वॉल्यूम, हेडफ़ोन और फ़ोन की बोलने वाली भाषा जाँचकर फिर कोशिश करें।",
                )}
            </div>
            {check === "confirm" ? (
              <div className="actions">
                <button type="button" onClick={() => setCheck("ok")}>
                  {t("Yes, I heard Avi", "हाँ, सुनाई दिया")}
                </button>
                <button type="button" onClick={() => setCheck("quiet")}>
                  {t("No sound", "आवाज़ नहीं आई")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={
                  !checking && (busy || listening || speaking || continuous)
                }
                onClick={() => (checking ? stop() : start(false, true))}
              >
                {checking
                  ? t("Stop test", "टेस्ट रोकें")
                  : t("Start check", "जाँच शुरू करें")}
              </button>
            )}
          </details>
        )}
        {Engine && (
          <details>
            <summary>{t("Voice commands", "आवाज़ के निर्देश")}</summary>
            <p>
              {t(
                "Say “Open jobs”, “Open equipment”, “Open scholarships”, “Open my matches” or “Open chat”.",
                "कहें “नौकरी खोलो”, “उपकरण खोलो”, “छात्रवृत्ति खोलो”, “मेरे सुझाव खोलो” या “चैट खोलो”।",
              )}
            </p>
          </details>
        )}
        <p id="voicePrivacy">
          {t(
            "Ask, then pause or press Stop listening to submit. Your browser may process speech online. Never speak ID numbers. Press Escape to stop.",
            "बोलने के बाद रुकें या सुनना बंद करें दबाएँ। ब्राउज़र आवाज़ ऑनलाइन प्रोसेस कर सकता है। पहचान नंबर न बोलें। रोकने के लिए Escape दबाएँ।",
          )}
        </p>
        <p role="status">
          {busy
            ? t("Waiting for Avi…", "अवि के जवाब का इंतज़ार है…")
            : finishing
              ? t("Processing speech…", "आवाज़ समझ रहे हैं…")
              : listening
                ? t("Listening…", "सुन रहे हैं…")
                : speaking
                  ? t("Reading aloud…", "जवाब सुना रहे हैं…")
                  : message}
        </p>
        <Link to="/account">
          {t("Customize voice in your profile", "प्रोफ़ाइल में आवाज़ की सेटिंग बदलें")}
        </Link>
      </div>
      {away && (speaking || continuous) && (
        <button
          className="aviDock"
          type="button"
          onClick={() => {
            stop();
            skipPlayback.current = busy;
            voiceQuery.current = false;
          }}
        >
          <Avi paused={!motion || failed} mood={mood} pose={pose} pulse={pulse} />
          <Square size={15} aria-hidden />
          {t("Stop Avi", "अवि को रोकें")}
        </button>
      )}
    </div>
  );
}


// Keep media off the network until the user chooses to watch.

// The portrait stays underneath until the first frame plays. Browser playback
// restrictions or missing codecs must never block speech or the text form.
function AviMotion({ onFailure }: { onFailure: () => void }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const failure = useRef(onFailure);
  useEffect(() => { failure.current = onFailure; }, [onFailure]);
  useEffect(() => {
    const video = ref.current!;
    let active = true;
    video.play().catch(() => {
      if (active) failure.current();
    });
    return () => {
      active = false;
      video.pause();
    };
  }, []);
  return (
    <video ref={ref} muted loop playsInline aria-hidden="true" tabIndex={-1}
      width={520} height={520} data-playing={playing}
      onPlaying={() => setPlaying(true)} onError={onFailure}>
      <source src="/avi/greeting.webm" type="video/webm" />
      <source src="/avi/greeting.mp4" type="video/mp4" onError={onFailure} />
    </video>
  );
}

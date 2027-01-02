import { geminiChat, geminiReply, chatSession } from "../support/assistantApi";
import { noticeHighlights } from "./notice";
import { greeting, isGreeting } from "../support/aviGreeting";
import { deviceReply, onDeviceAvailable } from "../support/devicePlan";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Send, MessagesSquare, Sparkles } from "lucide-react";
import { useLang } from "../language";
import { rank, topics } from "../support/guide";
import { Voice } from "../support/Voice";
type Reply = {
  source?: "device" | "guide" | "cloud";
  question: string;
  answer: string;
  path: string;
  label: string;
};
function respond(question: string, hi: boolean, last?: Reply): Reply {
  const t = (a: string, b: string) => (hi ? b : a);
  const q = question.toLowerCase();
  const reply = (answer: string, path: string, label: string) => ({
    question,
    answer,
    path,
    label,
  });
  if (isGreeting(q))
    return reply(greeting(hi), "/ai", t("Open AbilitiAI", "एबिलिटी एआई खोलें"));
  if (/@|(?:\p{N}[ \-]*){5,}/u.test(q))
    return {
      question: t("Private details hidden", "निजी जानकारी छिपाई गई"),
      answer: t(
        "Please ask again without email, phone or ID numbers.",
        "कृपया ईमेल, फ़ोन या पहचान संख्या हटाकर फिर पूछें।",
      ),
      path: "/account",
      label: t("Private account", "निजी खाता"),
    };
  if (
    /human|person to talk|contact support|real person|agent|इंसान|व्यक्ति|किसी से बात|volunteer help/.test(
      q,
    )
  )
    return reply(
      t(
        "Sign in to request help from a local volunteer. Pick a city, task and time. Wait for acceptance. This is not a live agent or emergency service.",
        "स्थानीय स्वयंसेवक के लिए लॉग इन करें। शहर, काम और समय चुनें। स्वीकृति की प्रतीक्षा करें। यहाँ लाइव एजेंट या आपातकालीन सेवा नहीं है।",
      ),
      "/assistance",
      t("Request volunteer help", "स्वयंसेवक से मदद लें"),
    );
  if (rank(q)[0] === "trust") {
    const guide = topics.find((row) => row[0] === "trust")!;
    return reply(guide[hi ? 5 : 4], guide[6], guide[hi ? 3 : 2]);
  }
  if (
    /login|sign in|password|otp|verify|verification|लॉग इन|पासवर्ड|सत्यापन/.test(
      q,
    )
  )
    return reply(
      t(
        "For a password reset, use Forgot password on the account page. For disability verification, sign in and create a review code only when you meet a moderator. Never send codes here.",
        "पासवर्ड बदलने के लिए खाते में पासवर्ड भूल गए चुनें। दिव्यांगता सत्यापन के लिए लॉग इन करके मॉडरेटर से मिलते समय ही जाँच कोड बनाएँ। कोड यहाँ न भेजें।",
      ),
      "/account",
      t("Account help", "खाता सहायता"),
    );
  if (/^(hi|hello|hey|नमस्ते|नमस्कार)[!। ]*$/.test(q))
    return reply(
      t(
        "Hello! Ask about jobs, scholarships, travel, disability cards or learning. For help with a planned task, request a volunteer.",
        "नमस्ते! नौकरी, छात्रवृत्ति, यात्रा, दिव्यांगता कार्ड या पढ़ाई के बारे में पूछें। किसी काम में मदद के लिए स्वयंसेवक खोजें।",
      ),
      "/assistance",
      t("Find a volunteer", "स्वयंसेवक खोजें"),
    );
  if (/brai?l|ब्रेल/.test(q))
    return reply(
      t(
        "Braille uses a six-dot cell for these letters. Start with A, dot 1. B adds dot 2. Try the letter builder and a video lesson.",
        "इन अक्षरों के लिए ब्रेल में छह बिंदुओं का सेल है। A में बिंदु 1 है। B के लिए 2 जोड़ें। वीडियो और अक्षर अभ्यास खोलें।",
      ),
      "/academy?topic=braille",
      t("Learn Braille", "ब्रेल सीखें"),
    );
  if (/sign language|\bisl\b|सांकेतिक|इशार/.test(q))
    return reply(
      t(
        "Start with a greeting, then practise fingerspelling your name. Watch the Indian Sign Language lessons at your own pace.",
        "अभिवादन से शुरू करें और उँगलियों से अपना नाम बताने का अभ्यास करें। अपनी गति से भारतीय सांकेतिक भाषा के वीडियो देखें।",
      ),
      "/academy",
      t("Watch ISL lessons", "वीडियो देखें"),
    );
  if (/game|quiz|खेल/.test(q))
    return reply(
      t(
        "Try a five-question Braille quiz or remember a sequence of words. Neither game has a time limit.",
        "ब्रेल के पाँच सवाल हल करें या शब्दों का क्रम याद रखें। समय सीमा नहीं है।",
      ),
      "/games",
      t("Play games", "खेलें"),
    );
  if (/ai tools?|एआई|seeing ai|lookout/.test(q))
    return reply(
      t(
        "Try the prompt builder for learning or interview practice. The library also lists tools that can describe images and read text.",
        "पढ़ाई या इंटरव्यू का सवाल तैयार करें। पुस्तकालय में तस्वीरें समझाने और टेक्स्ट पढ़ने के साधन भी हैं।",
      ),
      "/guides?tab=ai",
      t("AI tools", "एआई साधन"),
    );
  if (/blog|articles?|ब्लॉग|लेख/.test(q))
    return reply(
      t(
        "Read short guides about jobs, scholarships, assistive equipment and interview preparation.",
        "नौकरी, छात्रवृत्ति, सहायक उपकरण और इंटरव्यू की तैयारी पर लेख पढ़ें।",
      ),
      "/guides?tab=blog",
      t("Read articles", "लेख पढ़ें"),
    );
  if (/government sites|portals|websites|सरकारी वेबसाइट/.test(q))
    return reply(
      t(
        "The library lists official links for cards, equipment, scholarships, jobs and training.",
        "पुस्तकालय में कार्ड, उपकरण, छात्रवृत्ति, नौकरी और प्रशिक्षण के आधिकारिक लिंक हैं।",
      ),
      "/guides",
      t("Official portals", "सरकारी पोर्टल"),
    );
  if (
    last &&
    /^(next|how|where|tell me more|what next|more|आगे|कैसे|और बताओ|फिर क्या|kaise|aur batao)[?।! ]*$/.test(
      q,
    )
  ) {
    const next = last.path.startsWith("/jobs")
      ? t(
          "Choose a role, check qualifications and deadlines in the original notice, then apply on the employer’s site.",
          "पद चुनें। मूल विज्ञापन में योग्यता और तारीख जाँचकर नियोक्ता की वेबसाइट पर आवेदन करें।",
        )
      : last.path.startsWith("/academy")
        ? t(
            "Play the first lesson. Pause after one example, practise it, then repeat without looking.",
            "पहला पाठ चलाएँ। एक उदाहरण के बाद रोकें, अभ्यास करें और बिना देखे दोहराएँ।",
          )
        : last.path.startsWith("/ai")
          ? t(
              "Pick UDID or Railway ID. Follow the link to the relevant portal and keep the application reference private.",
              "यूडीआईडी या रेलवे कार्ड चुनें। संबंधित पोर्टल खोलें और आवेदन संख्या निजी रखें।",
            )
          : t(
              "Open the suggested page below. If you need help with a specific step, ask a volunteer.",
              "नीचे सुझाया पेज खोलें। किसी चरण में मदद चाहिए तो स्वयंसेवक से पूछें।",
            );
    return reply(next, last.path, last.label);
  }
  const id = /\bjobs?\b|नौकरी|naukri/.test(q) ? "work" : rank(q)[0],
    topic = topics.find((row) => row[0] === id);
  if (topic)
    return reply(
      topic[hi ? 5 : 4],
      ["rail", "identity"].includes(id) ? "/ai?guide=cards" : topic[6],
      topic[hi ? 3 : 2],
    );
  return reply(
    t(
      "I can guide you through Abiliti360. Try “find a job”, “rail concession” or “learn Braille”. You can also ask the community without sharing private details.",
      "मैं Abiliti360 इस्तेमाल करने में मदद कर सकता हूँ। नौकरी, रेल रियायत या ब्रेल के बारे में पूछें। निजी जानकारी दिए बिना समुदाय में भी सवाल पूछ सकते हैं।",
    ),
    "/community",
    t("Ask the community", "समुदाय से पूछें"),
  );
}
export default function Chat() {
  const lang = useLang();
  const [spoken, prefer] = useState<boolean | null>(null);
  const hi = spoken ?? lang.hi,
    t = (a: string, b: string) => (hi ? b : a);
  const [history, set] = useState<Reply[]>([]),
    [draft, type] = useState(""),
    [request, update] = useState(0);
  const [reset, remount] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history]);
  const input = useRef<HTMLTextAreaElement>(null);
  const last = history.at(-1);
  const [mode, selectMode] = useState<
    "guide" | "device" | "notice" | "cloud" | "consent"
  >("guide");
  const [member, identify] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [sessionAttempt, retrySession] = useState(0);
  useEffect(() => {
    if (mode !== "consent") return;
    let live = true;
    identify(null);
    setSessionError(false);
    chatSession()
      .then((token) => {
        if (live) identify(token?.payload.sub || "");
      })
      .catch(() => {
        if (live) setSessionError(true);
      });
    return () => {
      live = false;
    };
  }, [mode, sessionAttempt]);
  const [device, setDevice] = useState(false);
  const [pending, wait] = useState("");
  const [notice, notify] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    void onDeviceAvailable().then(setDevice);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, []);
  function clear() {
    active.current?.abort();
    active.current = null;
    set([]);
    type("");
    wait("");
    notify("");
    update(0);
    remount((n) => n + 1);
  }
  useEffect(() => {
    if (hi && mode === "device") {
      clear();
      selectMode("guide");
    }
  }, [hi, mode]);
  function cancel() {
    active.current?.abort();
    active.current = null;
    wait("");
    remount((n) => n + 1);
    notify(
      t(
        "Stopped. Edit your question or try again.",
        "रोक दिया। सवाल बदलें या फिर कोशिश करें।",
      ),
    );
  }
  function append(response: Reply) {
    set((prev) => [...prev.slice(-7), response]);
    type("");
    update((n) => n + 1);
    requestAnimationFrame(() =>
      input.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  async function send(q: string) {
    const question = q.trim();
    if (!question || active.current || mode === "consent") return;
    notify("");
    const local = respond(question, hi, last);
    if (mode === "guide") {
      append(local);
      return;
    }
    if (
      /@|(?:\p{N}[\s.()/-]*){5}|https?:\/\/|www\.|\b(?:password|otp|pin|aadhaar|aadhar|udid|passport|mobile|phone)\s*(?:no\.?|number|is)?\s*[:=\d]/iu.test(
        mode === "notice"
          ? question
              .normalize("NFKC")
              .replace(
                /\b(?:\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{4}-\d{2}-\d{2})\b/g,
                " date ",
              )
          : question.normalize("NFKC"),
      )
    ) {
      append({
        question: t("Private details hidden", "निजी जानकारी छिपाई गई"),
        answer: t(
          "Remove contact details, links and private numbers before asking.",
          "संपर्क जानकारी, लिंक और निजी नंबर हटाकर पूछें।",
        ),
        path: "",
        label: "",
      });
      return;
    }
    if (mode === "notice") {
      append({
        question: t("Public notice", "सार्वजनिक सूचना"),
        answer: noticeHighlights(question, hi),
        path: "",
        label: "",
      });
      return;
    }
    const control = new AbortController();
    active.current = control;
    const timeout = window.setTimeout(() => control.abort(), 30000);
    const signal = control.signal;
    wait(question);
    type(question);
    try {
      const context = history
        .filter((r) => r.source === mode)
        .slice(-2)
        .map(({ question, answer }) => ({ question, answer }));
      const answer =
        mode === "cloud"
          ? await geminiReply(question, context, hi, member || "", signal)
          : await deviceReply(question, context, signal);
      if (active.current !== control) return;
      append({ question, answer, source: mode, path: "", label: "" });
    } catch (e) {
      if (active.current !== control) return;
      if (e instanceof Error && e.message === "session") {
        clear();
        identify("");
        selectMode("consent");
        return;
      }
      notify(
        e instanceof Error && e.message === "429"
          ? t(
              "Daily limit reached. Local guides are still available.",
              "आज की सीमा पूरी हुई। स्थानीय गाइड उपलब्ध हैं।",
            )
          : e instanceof Error && e.message === "400"
            ? t(
                "Remove private details or clear the conversation before trying again.",
                "निजी जानकारी हटाएँ या बातचीत साफ़ करें।",
              )
            : t(
                "AI unavailable. Showing a local guide instead.",
                "एआई उपलब्ध नहीं है। स्थानीय गाइड दिखाई गई है।",
              ),
      );
      append({ ...local, source: "guide" });
    } finally {
      window.clearTimeout(timeout);
      if (active.current === control) {
        active.current = null;
        wait("");
      }
    }
  }
  return (
    <section lang={hi ? "hi" : "en"} className="exBox aviWorkspace">
      <div className="exRow aviHeader">
        <div className="aviIdentity">
          <span className="aviAvatar" aria-hidden="true"><Sparkles size={27} /></span>
          <h2>{t("Chat with Avi", "अवि से बात करें")}</h2>
        </div>
        <button disabled={!!pending} onClick={() => prefer(!hi)}>
          {hi ? "English" : "हिन्दी"}
        </button>
      </div>
      <Link className="aviAgentLink" to="/ai?agent=hynes">
        {t("Plan with Hynes", "Hynes के साथ योजना बनाएँ")} →
      </Link>
      <div className="aviModes">
        <p>
          {t(
            "Ask by voice or type. This page keeps eight exchanges. Switching modes clears them.",
            "बोलकर या लिखकर पूछें। इस पेज पर आठ बातचीत रहती हैं। मोड बदलने से वे हट जाएँगी।",
          )}
        </p>
        <div className="exRow">
          <button
            aria-pressed={mode === "guide"}
            onClick={() => {
              if (mode !== "guide") {
                clear();
                selectMode("guide");
              }
            }}
          >
            {t("Local guides", "स्थानीय गाइड")}
          </button>
          {geminiChat && (
            <button
              aria-pressed={mode === "cloud" || mode === "consent"}
              onClick={() => {
                if (mode !== "cloud" && mode !== "consent") {
                  clear();
                  identify(null);
                  selectMode("consent");
                }
              }}
            >
              {t("Gemini chat", "Gemini चैट")}
            </button>
          )}
          <button
            aria-pressed={mode === "notice"}
            onClick={() => {
              if (mode !== "notice") {
                clear();
                selectMode("notice");
              }
            }}
          >
            {t("Read a notice", "सूचना पढ़ें")}
          </button>
          {!hi && device && (
            <button
              aria-pressed={mode === "device"}
              onClick={() => {
                if (mode !== "device") {
                  clear();
                  selectMode("device");
                }
              }}
            >
              On-device AI
            </button>
          )}
          <Link to="/match">
            {t("Find matches with my profile", "प्रोफ़ाइल से सुझाव खोजें")}
          </Link>
        </div>
        {mode === "consent" && (
          <div className="chatConsent">
            <strong>{t("Before you start · 18+", "शुरू करने से पहले · 18+")}</strong>
            <p>
              {t(
                "Google Gemini will receive each question you send, including pasted text or voice transcripts, and up to two previous Gemini exchanges. Google may retain or review this content. Keep personal, medical, financial and ID details out. We exclude your profile, audio and local chat.",
                "हर सवाल, चिपकाया गया टेक्स्ट या आवाज़ से लिखा सवाल और पिछली दो Gemini बातचीत Google Gemini को जाएँगी। Google इनकी समीक्षा कर सकता है या इन्हें रख सकता है। निजी, मेडिकल, वित्तीय या पहचान की जानकारी न दें। आपकी प्रोफ़ाइल, ऑडियो और स्थानीय चैट शामिल नहीं हैं।",
              )}
            </p>
            {sessionError ? (
              <div>
                <p role="alert">
                  {t(
                    "Could not check your session. Try again without signing out.",
                    "सत्र की जाँच नहीं हुई। लॉग आउट किए बिना फिर कोशिश करें।",
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => retrySession((n) => n + 1)}
                >
                  {t("Retry session", "फिर कोशिश करें")}
                </button>
              </div>
            ) : member === null ? (
              <p role="status">{t("Checking sign-in…", "लॉग इन जाँच रहे हैं…")}</p>
            ) : member ? (
              <button
                type="button"
                className="primary"
                onClick={() => selectMode("cloud")}
              >
                {t(
                  "I’m 18+ and agree to use Gemini",
                  "मैं 18+ हूँ और Gemini के लिए सहमत हूँ",
                )}
              </button>
            ) : (
              <Link to="/account">
                {t("Sign in to use Gemini chat", "Gemini चैट के लिए लॉग इन करें")}
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                clear();
                selectMode("guide");
              }}
            >
              {t("Stay with local guides", "स्थानीय गाइड इस्तेमाल करें")}
            </button>
          </div>
        )}
        {mode === "cloud" && (
          <p>
            {t(
              "Gemini is on. Leave out private details. Check important answers with official sources. Choose Local guides to stop sharing.",
              "Gemini चालू है। निजी जानकारी न दें। ज़रूरी जवाब आधिकारिक स्रोत से जाँचें। साझा करना रोकने के लिए स्थानीय गाइड चुनें।",
            )}
          </p>
        )}
        {mode === "notice" && (
          <p>
            {t(
              "Paste public notice text only, without links or IDs. Avi highlights lines about dates, eligibility and documents on this device.",
              "सिर्फ़ सार्वजनिक सूचना का टेक्स्ट चिपकाएँ। लिंक या पहचान नंबर हटा दें। अवि इसी डिवाइस पर तारीख, पात्रता और दस्तावेज़ वाली पंक्तियाँ चुनेगा।",
            )}
          </p>
        )}
        {mode === "device" && (
          <p>
            Your browser uses your question and two recent exchanges on this
            device. Leave out personal data. Verify important details.
          </p>
        )}
        {mode === "guide" && (
          <p>
            {t(
              "Guide answers are matched on this device. Leave out private information.",
              "गाइड इसी डिवाइस पर खोजी जाती हैं। निजी जानकारी न दें।",
            )}
          </p>
        )}
      </div>
      {mode !== "consent" && (
        <>
          {!history.length && (
            <div className="aviWelcome">
              <MessagesSquare size={32} aria-hidden="true" />
              <p>
              {t(
                "Start with a suggested question or type your own. For peer advice, visit the community discussion.",
                "सुझाया गया सवाल चुनें या अपना सवाल लिखें। साथियों की सलाह के लिए समुदाय देखें।",
              )}{" "}
              <Link to="/community">
                {t("Community discussion", "समुदाय चर्चा")}
              </Link>
              </p>
            </div>
          )}
          <div
            role="log"
            ref={log}
            tabIndex={history.length ? 0 : -1}
            aria-label={t("Conversation", "बातचीत")}
            aria-relevant="additions"
            className="exLog"
          >
            {history.map((r, i) => (
              <div className="aviExchange" key={request - history.length + i}>
                <p className="exSent">{r.question}</p>
                <div className="exReply">
                  {r.source && (
                    <strong>
                      {r.source === "cloud"
                        ? "Avi · Gemini"
                        : r.source === "device"
                          ? "Avi · On-device AI"
                          : t("Local guide", "स्थानीय गाइड")}
                    </strong>
                  )}
                  <p>{r.answer}</p>
                  {r.path && <Link to={r.path}>{r.label} →</Link>}
                </div>
              </div>
            ))}
          </div>
          <div className="exRow aviSuggestions">
            {(mode === "notice"
              ? []
              : mode !== "guide"
                ? [
                    t(
                      "Explain Braille in simple words",
                      "ब्रेल आसान भाषा में समझाएँ",
                    ),
                    t(
                      "How can I prepare for an interview?",
                      "इंटरव्यू की तैयारी कैसे करूँ?",
                    ),
                    ...(last ? [t("Give an example", "उदाहरण दें")] : []),
                  ]
                : [
                    t("Find a job", "नौकरी खोजें"),
                    t("Learn Braille", "ब्रेल सीखें"),
                    t("Rail concession", "रेल रियायत"),
                    ...(last ? [t("What next?", "आगे?")] : []),
                  ]
            ).map((v) => (
              <button disabled={!!pending} key={v} onClick={() => send(v)}>
                {v}
              </button>
            ))}
          </div>
          <div role="status">
            {pending
              ? t("Avi is preparing a reply…", "अवि जवाब तैयार कर रहा है…")
              : notice}
          </div>
          {pending && (
            <button type="button" onClick={cancel}>
              {t("Cancel reply", "जवाब रोकें")}
            </button>
          )}
          <form
            className="aviComposer"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <label>
              {mode === "notice"
                ? t("Public notice text", "सूचना का टेक्स्ट")
                : t("Ask a question", "सवाल पूछें")}
              <textarea
                ref={input}
                rows={mode === "notice" ? 5 : 2}
                maxLength={
                  mode === "notice" ? 6000 : mode === "guide" ? 360 : 1200
                }
                placeholder={
                  mode === "guide" || mode === "notice"
                    ? undefined
                    : t(
                        "Ask a follow-up or paste a short public notice to explain…",
                        "अगला सवाल पूछें या कोई छोटी सार्वजनिक सूचना चिपकाएँ…",
                      )
                }
                readOnly={!!pending}
                autoComplete="off"
                value={draft}
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    mode !== "notice" &&
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
              />
            </label>
            <p>
              {draft.length} /{" "}
              {mode === "notice" ? 6000 : mode === "guide" ? 360 : 1200} ·{" "}
              {mode !== "notice" &&
                t(
                  "Enter to send; Shift+Enter for a new line.",
                  "भेजने के लिए Enter; नई पंक्ति के लिए Shift+Enter।",
                )}
            </p>
            <div className="exRow">
              <button className="primary" disabled={!!pending || !draft.trim()}>
                <Send size={17} />
                {mode === "notice"
                  ? t("Highlight key lines", "मुख्य पंक्तियाँ चुनें")
                  : t("Send", "भेजें")}
              </button>
              <button
                type="button"
                onClick={() => {
                  clear();
                  input.current?.focus();
                }}
              >
                {t("Clear chat", "चैट हटाएँ")}
              </button>
              <Link to="/assistance">
                {t("Get volunteer support", "स्वयंसेवक से मदद लें")}
              </Link>
            </div>
          </form>
          <Voice
            aviMood={notice ? "care" : last && isGreeting(last.question) ? "happy" : "welcome"}
            conversation
            busy={!!pending}
            key={reset}
            hi={hi}
            answer={last?.answer || ""}
            request={request}
            onQuery={send}
            onLanguage={prefer}
          />
        </>
      )}
    </section>
  );
}


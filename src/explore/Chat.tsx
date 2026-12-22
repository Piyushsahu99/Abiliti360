import { greeting, isGreeting } from "../support/aviGreeting";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import { useLang } from "../language";
import { rank, topics } from "../support/guide";
import { Voice } from "../support/Voice";
type Reply = { question: string; answer: string; path: string; label: string };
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
  const input = useRef<HTMLTextAreaElement>(null);
  const last = history.at(-1);
  function send(q: string) {
    if (!q.trim()) return;
    const response = respond(q.trim(), hi, last);
    set([...history.slice(-7), response]);
    type("");
    update((n) => n + 1);
    requestAnimationFrame(() =>
      input.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  return (
    <section lang={hi ? "hi" : "en"} className="exBox">
      <div className="exRow">
        <h2>{t("Abiliti360 guide", "Abiliti360 सहायक")}</h2>
        <button onClick={() => prefer(!hi)}>{hi ? "English" : "हिन्दी"}</button>
      </div>
      <p>
        {t(
          "Automated replies use app guides. Only the last eight exchanges stay on this page. Leave out private details.",
          "जवाब ऐप की गाइड से मिलते हैं। केवल पिछली आठ बातचीत इसी पेज पर रहती हैं। निजी जानकारी न लिखें।",
        )}
      </p>
      <div
        role="log"
        aria-label={t("Conversation", "बातचीत")}
        aria-relevant="additions"
        className="exLog"
      >
        {history.map((r, i) => (
          <div key={request - history.length + i}>
            <p className="exSent">{r.question}</p>
            <div className="exReply">
              <p>{r.answer}</p>
              <Link to={r.path}>{r.label} →</Link>
            </div>
          </div>
        ))}
      </div>
      <div className="exRow">
        {[
          t("Find a job", "नौकरी खोजें"),
          t("Learn Braille", "ब्रेल सीखें"),
          t("Rail concession", "रेल रियायत"),
          ...(last ? [t("What next?", "आगे?")] : []),
        ].map((v) => (
          <button key={v} onClick={() => send(v)}>
            {v}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label>
          {t("Ask a question", "सवाल पूछें")}
          <textarea
            ref={input}
            rows={2}
            maxLength={360}
            autoComplete="off"
            value={draft}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (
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
        <div className="exRow">
          <button className="primary" disabled={!draft.trim()}>
            <Send size={17} />
            {t("Send", "भेजें")}
          </button>
          <button
            type="button"
            onClick={() => {
              set([]);
              type("");
              update(0);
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
        hi={hi}
        answer={last?.answer || ""}
        request={request}
        onQuery={send}
        onLanguage={prefer}
      />
    </section>
  );
}

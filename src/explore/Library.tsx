import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, Landmark, Sparkles } from "lucide-react";
import { useLang } from "../language";
import { FreeResources } from "./FreeResources";
const portals = [
  [
    "DEPwD",
    "https://depwd.gov.in/en/",
    "Start here for national disability programmes, notices and guidelines.",
    "दिव्यांगजन के लिए राष्ट्रीय योजनाएँ, सूचनाएँ और दिशानिर्देश देखें।",
  ],
  [
    "UDID",
    "https://swavlambancard.gov.in/",
    "Apply for a disability certificate or track your UDID card.",
    "दिव्यांगता प्रमाण पत्र के लिए आवेदन करें या यूडीआईडी की स्थिति देखें।",
  ],
  [
    "ARJUN · ADIP",
    "https://adip.depwd.gov.in/",
    "Check the application route for assistive devices.",
    "सहायक उपकरण के लिए आवेदन की प्रक्रिया देखें।",
  ],
  [
    "National Scholarship Portal",
    "https://scholarships.gov.in/",
    "Check scholarship notices and application windows.",
    "छात्रवृत्ति की सूचनाएँ और आवेदन की तारीखें देखें।",
  ],
  [
    "National Career Service",
    "https://www.ncs.gov.in/",
    "Explore jobs, career services and job fairs.",
    "नौकरी, करियर सेवाएँ और रोज़गार मेले खोजें।",
  ],
  [
    "PM-DAKSH · DEPwD",
    "https://pmdaksh.depwd.gov.in/",
    "Explore skill development for persons with disabilities.",
    "दिव्यांगजन के लिए कौशल प्रशिक्षण देखें।",
  ],
  [
    "Indian Railways · Divyangjan",
    "https://divyangjanid.indianrail.gov.in/",
    "Check railway concession card requirements and apply.",
    "रेलवे रियायत कार्ड की शर्तें देखें और आवेदन करें।",
  ],
  [
    "ISLRTC",
    "https://islrtc.nic.in/video-gallery/",
    "Learn from the Indian Sign Language video gallery.",
    "भारतीय सांकेतिक भाषा के वीडियो से सीखें।",
  ],
];
const tools = [
  [
    "Microsoft Seeing AI",
    "https://www.seeingai.com/",
    "Use a camera to read printed text or explore a scene. Try it with a book cover first.",
    "कैमरे से छपा टेक्स्ट पढ़ें या दृश्य समझें। पहले किसी किताब के कवर पर आज़माएँ।",
  ],
  [
    "Google Lookout",
    "https://support.google.com/accessibility/android/answer/9031274",
    "Explore text and objects with an Android camera. Follow the setup guide to choose a mode.",
    "एंड्रॉयड कैमरे से शब्द और चीज़ें पहचानें। सेटअप गाइड में मोड चुनें।",
  ],
  [
    "Be My Eyes · Be My AI",
    "https://www.bemyeyes.com/",
    "Ask about an image or connect with a volunteer for visual assistance.",
    "तस्वीर के बारे में पूछें या देखने में सहायता के लिए स्वयंसेवक से जुड़ें।",
  ],
];
const posts = [
  [
    2,
    "Schemes",
    "योजनाएँ",
    "Need a wheelchair? Start with three questions",
    "व्हीलचेयर चाहिए? तीन सवालों से शुरुआत करें",
    "Before you choose a model, write down where you will use it. Will it pass through your doorway? Can you take it on your usual transport? Who nearby can adjust or repair it?",
    "मॉडल चुनने से पहले सोचें कि इसे कहाँ इस्तेमाल करेंगे। क्या यह दरवाज़े से निकलेगी? क्या इसे रोज़ की यात्रा में ले जा सकेंगे? पास में इसकी सेटिंग या मरम्मत कौन करेगा?",
    "Look at the current ADIP guidance and the ARJUN portal. Confirm the device category, eligibility, required documents and assessment process with the implementing agency. Ask whether the appointment location is accessible before travelling.",
    "ADIP के ताज़ा निर्देश और अर्जुन पोर्टल देखें। संबंधित संस्था से उपकरण की श्रेणी, पात्रता, कागज़ और आकलन की प्रक्रिया पूछें। यात्रा से पहले जाँचें कि केंद्र सुलभ है।",
    "Keep your application reference private. If you need a short-term loan while you wait, explore equipment listings and confirm dates with the owner. A listing is separate from scheme approval.",
    "आवेदन संख्या निजी रखें। इंतज़ार के दौरान थोड़े समय के लिए उपकरण चाहिए तो मालिक से तारीख तय करें। सूची से उपकरण लेने और योजना की मंज़ूरी की प्रक्रिया अलग है।",
    "/equipment",
  ],
  [
    3,
    "Schemes",
    "योजनाएँ",
    "Plan a scholarship application before the deadline",
    "छात्रवृत्ति की तैयारी समय से कैसे करें",
    "Start with your current course, year of study and whether this is a fresh application or renewal. Match those details to the current academic year’s notice before collecting paperwork.",
    "अपना कोर्स, पढ़ाई का वर्ष और नया आवेदन या नवीनीकरण लिखें। कागज़ जुटाने से पहले चालू सत्र की सूचना से मिलान करें।",
    "Check the exact document list on the National Scholarship Portal. Ask your institute who handles verification. Record the student submission deadline and any separate institute verification date.",
    "राष्ट्रीय छात्रवृत्ति पोर्टल पर दस्तावेज़ों की सही सूची देखें। संस्थान से पूछें कि सत्यापन कौन करता है। आवेदन और संस्थान की जाँच की अलग तारीखें हों तो दोनों लिखें।",
    "Save your acknowledgement. Revisit the portal for corrections or status updates. If a link asks for an OTP outside the official process, stop and contact your institute.",
    "पावती सँभालें। सुधार और स्थिति के लिए पोर्टल फिर देखें। आधिकारिक प्रक्रिया से बाहर ओटीपी माँगा जाए तो रुकें और संस्थान से बात करें।",
    "/scholarships",
  ],
  [
    4,
    "Jobs",
    "नौकरी",
    "How to read a job notice before you apply",
    "आवेदन से पहले भर्ती विज्ञापन कैसे पढ़ें",
    "Pick a role you can describe in one sentence. Search by the actual skill, such as spreadsheet reporting, and compare the employer’s original notice with the job board summary.",
    "ऐसा पद चुनें जिसे एक वाक्य में समझा सकें। स्प्रेडशीट रिपोर्टिंग जैसे कौशल से खोजें। नौकरी की वेबसाइट पर दी जानकारी की तुलना नियोक्ता के मूल विज्ञापन से करें।",
    "Check the location, essential qualification, deadline and selection stages. If you need a reserved vacancy, look for the exact category in the notice. Ask the recruiter to clarify anything missing.",
    "स्थान, आवश्यक योग्यता, अंतिम तिथि और चयन के चरण जाँचें। आरक्षित पद के लिए विज्ञापन में अपनी सही श्रेणी देखें। जानकारी कम हो तो भर्ती टीम से पूछें।",
    "National Career Service offers its services free of charge. Treat a payment demand in its name as a warning. Visit the portal directly and check the listing before you respond.",
    "राष्ट्रीय करियर सेवा की सेवाएँ निःशुल्क हैं। इसके नाम पर पैसे माँगे जाएँ तो सावधान रहें। जवाब देने से पहले सीधे पोर्टल पर विज्ञापन देखें।",
    "/jobs",
  ],
  [
    5,
    "Jobs",
    "नौकरी",
    "Turn a training course into an interview example",
    "प्रशिक्षण को इंटरव्यू के उदाहरण में बदलें",
    "Choose one skill the job asks for. Compare the course language, format, location and access arrangements before enrolling. PM-DAKSH is one place to explore training options.",
    "नौकरी के लिए ज़रूरी एक कौशल चुनें। दाखिले से पहले भाषा, पढ़ने का तरीका, स्थान और सुलभता देखें। पीएम-दक्ष पर प्रशिक्षण के विकल्प देख सकते हैं।",
    "Build a small sample using fictional data. For example, create an accessible attendance sheet with named columns, keyboard navigation and a short written summary.",
    "काल्पनिक डेटा से छोटा नमूना बनाएँ। जैसे स्पष्ट कॉलम नामों, कीबोर्ड से काम करने की सुविधा और छोटे सारांश वाली उपस्थिति शीट।",
    "Practise explaining the task, your approach and the result. If you use a screen reader, ask for an accessible test file in advance and confirm the format before your interview.",
    "काम, अपना तरीका और परिणाम समझाने का अभ्यास करें। स्क्रीन रीडर इस्तेमाल करते हैं तो पहले ही सुलभ टेस्ट फ़ाइल माँगें और इंटरव्यू से पहले फ़ॉर्मेट तय करें।",
    "/learning",
  ],
] as const;
function Prompt() {
  const { t } = useLang();
  const [goal, set] = useState("job"),
    [topic, write] = useState(""),
    [status, report] = useState("");
  const text =
    topic.trim() +
    " — " +
    (goal === "job"
      ? t(
          "Ask me one interview question at a time for this role. Wait for my answer, then give one improvement and a short example.",
          "इस पद के लिए एक बार में एक इंटरव्यू सवाल पूछें। मेरे जवाब के बाद एक सुधार और छोटा उदाहरण दें।",
        )
      : goal === "learn"
        ? t(
            "Teach me this topic in three steps using plain language. Describe diagrams in words and end with a practice question.",
            "यह विषय सरल भाषा में तीन चरणों में सिखाएँ। चित्रों को शब्दों में समझाएँ और अंत में अभ्यास का सवाल दें।",
          )
        : t(
            "Turn this notice into a checklist. Separate dates, documents and eligibility. Flag missing information. Do not invent requirements.",
            "इस सूचना से सूची बनाएँ। तारीख, दस्तावेज़ और पात्रता अलग रखें। अधूरी जानकारी बताएँ। अपनी ओर से शर्त न जोड़ें।",
          ));
  return (
    <section className="exBox">
      <h2>{t("Build an AI prompt", "एआई के लिए सवाल तैयार करें")}</h2>
      <p>
        {t(
          "Create a prompt here and paste it into your preferred assistant. No text is sent automatically.",
          "यहाँ सवाल तैयार करके अपने पसंदीदा सहायक में पेस्ट करें। कुछ भी अपने आप नहीं भेजा जाता।",
        )}
      </p>
      <label>
        {t("Goal", "लक्ष्य")}
        <select
          value={goal}
          onChange={(e) => {
            set(e.target.value);
            report("");
          }}
        >
          <option value="job">{t("Mock interview", "इंटरव्यू अभ्यास")}</option>
          <option value="learn">{t("Learn a topic", "विषय सीखें")}</option>
          <option value="notice">
            {t("Simplify a notice", "सूचना सरल करें")}
          </option>
        </select>
      </label>
      <label>
        {t("Role, topic or public notice", "पद, विषय या सार्वजनिक सूचना")}
        <textarea
          value={topic}
          maxLength={1400}
          onChange={(e) => {
            write(e.target.value);
            report("");
          }}
        />
      </label>
      {topic.trim() && (
        <>
          <p>{text}</p>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                report(t("Prompt copied.", "सवाल कॉपी हुआ।"));
              } catch {
                report(
                  t(
                    "Select and copy the text above.",
                    "ऊपर का टेक्स्ट चुनकर कॉपी करें।",
                  ),
                );
              }
            }}
          >
            {t("Copy prompt", "सवाल कॉपी करें")}
          </button>
        </>
      )}
      <div role="status">{status}</div>
    </section>
  );
}
export default function Library() {
  const { t } = useLang();
  const [params, change] = useSearchParams();
  const tab = params.get("tab") || "sites";
  const [filter, set] = useState("all");
  return (
    <>
      <div className="exRow">
        {(["sites", "blog", "ai", "free"] as const).map((v, i) => {
          const Icon = [Landmark, BookOpen, Sparkles, BookOpen][i];
          return (
            <button
              key={v}
              aria-pressed={v === tab}
              onClick={() => change({ tab: v })}
            >
              <Icon size={18} />
              {
                [
                  t("Government sites", "सरकारी वेबसाइट"),
                  t("Blog", "ब्लॉग"),
                  t("AI tools", "एआई साधन"),
                  t("Free assistive tools", "निःशुल्क सहायक साधन"),
                ][i]
              }
            </button>
          );
        })}
      </div>
      {tab === "free" ? <FreeResources /> : tab === "blog" ? (
        <>
          <label>
            {t("Show articles", "लेख दिखाएँ")}
            <select value={filter} onChange={(e) => set(e.target.value)}>
              {["all", "Jobs", "Schemes"].map((v, i) => (
                <option key={v} value={v}>
                  {
                    [
                      t("All topics", "सभी विषय"),
                      t("Jobs", "नौकरी"),
                      t("Schemes", "योजनाएँ"),
                    ][i]
                  }
                </option>
              ))}
            </select>
          </label>
          {posts
            .filter((p) => filter === "all" || p[1] === filter)
            .map(([source, a, b, en, hi, x, y, j, k, m, n, path]) => (
              <details className="exBox" key={en}>
                <summary>
                  <span className="exLabel">{t(a, b)}</span> {t(en, hi)}
                </summary>
                <p>{t(x, y)}</p>
                <p>{t(j, k)}</p>
                <p>{t(m, n)}</p>
                <div className="exRow">
                  <a href={portals[source][1]}>{portals[source][0]} ↗</a>
                  <Link to={path}>{t("Explore in Abiliti360", "ऐप में देखें")}</Link>
                </div>
              </details>
            ))}
        </>
      ) : (
        <>
          {tab === "ai" && (
            <>
              <Prompt />
              <p>
                {t(
                  "Check AI answers against original sources. Avoid sharing IDs or private images with third-party tools.",
                  "एआई के जवाब मूल स्रोत से जाँचें। बाहरी साधनों पर पहचान पत्र या निजी तस्वीरें साझा न करें।",
                )}
              </p>
            </>
          )}
          <div className="exGrid">
            {(tab === "ai" ? tools : portals).map(([name, url, en, hi]) => (
              <article className="exBox" key={url}>
                <h2>
                  <a href={url}>
                    {name} <ArrowUpRight size={18} />
                  </a>
                </h2>
                <p>{t(en, hi)}</p>
                <small>{new URL(url).hostname}</small>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}


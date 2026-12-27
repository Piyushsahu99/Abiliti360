import { useState } from "react";
import { ArrowUpRight, BookOpen, Eye, MessageSquare, Monitor, Captions } from "lucide-react";
import { useLang } from "../language";

const categories = ["Vision", "Communication", "Reading", "Learning", "Device access"] as const;
type Category = typeof categories[number];
type Resource = {name:string; category:Category; provider:string; url:string; cost:string; en:string; hi:string; platform:string};
export const freeResources: Resource[] = [
  {name:"NVDA", category:"Vision", provider:"NV Access", url:"https://www.nvaccess.org/download/", cost:"Free and open source", en:"Read Windows screens with speech or a refreshable Braille display.", hi:"विंडोज़ स्क्रीन को आवाज़ या ब्रेल डिस्प्ले से पढ़ें।", platform:"Windows"},
  {name:"NVDA User Guide", category:"Learning", provider:"NV Access", url:"https://download.nvaccess.org/releases/stable/documentation/en/userGuide.html", cost:"Free guide", en:"Learn navigation, keyboard commands and screen reader basics.", hi:"स्क्रीन रीडर और कीबोर्ड से नेविगेशन सीखें।", platform:"Web"},
  {name:"Seeing AI", category:"Vision", provider:"Microsoft", url:"https://www.microsoft.com/en-us/garage/wp-content/uploads/2025/04/Seeing-AI-User-Manual.pdf", cost:"Free app; device required", en:"Read text and describe objects using your phone; the official manual links to installation.", hi:"फ़ोन से टेक्स्ट और वस्तुओं का वर्णन सुनें।", platform:"Android / iOS"},
  {name:"Lookout", category:"Vision", provider:"Google", url:"https://support.google.com/accessibility/android/answer/9031274", cost:"Free app; device required", en:"Explore nearby objects and printed words with assisted vision. Hindi is supported.", hi:"आसपास की चीज़ें और छपे शब्द पहचानें। हिंदी उपलब्ध है।", platform:"Android"},
  {name:"ISL Dictionary", category:"Learning", provider:"ISLRTC · Government of India", url:"https://islrtc.nic.in/isl-dictionary/", cost:"Free lessons", en:"Study Indian Sign Language dictionary videos from the government training centre.", hi:"भारतीय सांकेतिक भाषा के आधिकारिक शब्दकोश से सीखें।", platform:"Web"},
  {name:"DIKSHA – ISL lessons", category:"Learning", provider:"Government of India", url:"https://diksha.gov.in/", cost:"Free learning content", en:"Search a word followed by ‘Sign Language’ to find ISLRTC dictionary videos.", hi:"शब्द के साथ ‘Sign Language’ खोजें और वीडियो देखें।", platform:"Web / mobile"},
  {name:"Thorium Reader", category:"Reading", provider:"DAISY Consortium", url:"https://daisy.org/info-help/guidance-training/reading-systems/thorium-epub-reader-quick-start-guide/", cost:"Free and open source", en:"Read EPUB and DAISY books with keyboard, text-to-speech, contrast and adjustable text.", hi:"ई-बुक को आवाज़, कीबोर्ड और बड़े अक्षरों से पढ़ें।", platform:"Windows / macOS / Linux"},
  {name:"Sugamya Pustakalaya", category:"Reading", provider:"DEPwD · Government of India", url:"https://depwd.gov.in/en/sugamya-pustakalaya/", cost:"Eligibility / library access rules apply", en:"Explore accessible books for people with print disabilities. Check registration and access conditions.", hi:"प्रिंट दिव्यांगता के लिए सुलभ किताबें और पंजीकरण की शर्तें देखें।", platform:"Web"},
  {name:"Cboard AAC", category:"Communication", provider:"Cboard", url:"https://www.cboard.io/en/pricing/", cost:"Free basic plan; optional paid features", en:"Build symbol-based communication boards with speech output.", hi:"संकेतों और आवाज़ से अपनी बात कहने के लिए बोर्ड बनाएँ।", platform:"Web / mobile"},
  {name:"Global Symbols", category:"Communication", provider:"Global Symbols", url:"https://globalsymbols.com/about?locale=en", cost:"Free board builder", en:"Create and discover communication symbol boards; check each set’s licence before reuse.", hi:"बातचीत के लिए संकेत बोर्ड बनाएँ और लाइसेंस जाँचें।", platform:"Web"},
  {name:"My Computer My Way", category:"Device access", provider:"AbilityNet", url:"https://abilitynet.org.uk/factsheets/learning-disabilities-and-computing", cost:"Free step-by-step guides", en:"Find device adjustments for vision, hearing, motor and cognitive access.", hi:"देखने, सुनने, चलाने और समझने के लिए डिवाइस सेटिंग सीखें।", platform:"Web"},
];
const icons = {Vision:Eye, Communication:MessageSquare, Reading:BookOpen, Learning:Captions, "Device access":Monitor};
export function FreeResources({ learningOnly = false }: {learningOnly?:boolean}) {
  const {t} = useLang();
  const [category,setCategory]=useState("all");
  const [query,setQuery]=useState("");
  const base=freeResources.filter(r => !learningOnly || ["Learning","Reading","Device access"].includes(r.category));
  const results=base.filter(r=>(category==="all"||r.category===category) && (r.name+" "+r.provider+" "+r.en+" "+r.hi+" "+r.platform).toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="freeResources" aria-label={t("Trusted assistive resources","विश्वसनीय सहायक साधन")}>
    <h2>{t("Free and accessible tools", "निःशुल्क सुलभ साधन")}</h2>
    <p>{t("Original provider links, checked 27 December 2026. Free tiers and eligibility are listed separately. No paid purchase or account is opened here.", "मूल संस्था के लिंक, 27 दिसंबर 2026 को जाँचे गए। निःशुल्क सुविधाएँ और पात्रता अलग दिखाई गई हैं।")}</p>
    <div className="resourceFilters">
      <label>{t("Search assistive resources","सहायक साधन खोजें")}<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="NVDA, Braille, AAC…"/></label>
      <label>{t("Access category","सुलभता श्रेणी")}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">{t("All categories","सभी श्रेणियाँ")}</option>{categories.filter(c=>base.some(r=>r.category===c)).map(c=><option key={c}>{c}</option>)}</select></label>
    </div>
    <p role="status">{results.length} {t("resources","साधन")}</p>
    <div className="exGrid resourceCards">{results.map(r=>{const Icon=icons[r.category];return <article className="exBox freeCard" key={r.name}>
      <span className="resourceIcon"><Icon size={24} aria-hidden="true"/></span>
      <span className="exLabel">{r.category}</span><h3>{r.name}</h3>
      <p>{t(r.en,r.hi)}</p><p><strong>{r.cost}</strong> · {r.platform}</p><small>{r.provider} · {new URL(r.url).hostname}</small>
      <a href={r.url} target="_blank" rel="noopener noreferrer">{t("Official resource","आधिकारिक साधन")} <ArrowUpRight size={16} aria-hidden="true"/><span className="sr-only"> — {r.name}</span></a>
    </article>})}</div>
    {!results.length && <p>{t("No matching resources. Try another search.","कोई साधन नहीं मिला। दूसरा शब्द खोजें।")}</p>}
    <p>{t("External tools have their own privacy rules. Do not share identity documents or use camera tools for critical safety decisions.","बाहरी साधनों की अपनी गोपनीयता नीतियाँ हैं। पहचान पत्र साझा न करें या सुरक्षा निर्णयों के लिए कैमरा साधनों पर निर्भर न रहें।")}</p>
  </section>;
}

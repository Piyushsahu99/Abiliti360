import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
const key = "abiliti360.language";
const Context = createContext({
  hi: false,
  t: (en: string, _hi: string) => en,
  toggle: () => {},
});
export const useLang = () => useContext(Context);
export function Language({ children }: { children: ReactNode }) {
  const [hi, set] = useState(() => {
    try {
      return localStorage.getItem(key) === "hi";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.lang = hi ? "hi" : "en";
    try {
      localStorage.setItem(key, hi ? "hi" : "en");
    } catch {}
  }, [hi]);
  return (
    <Context.Provider
      value={{ hi, t: (en, h) => (hi ? h : en), toggle: () => set(!hi) }}
    >
      {children}
    </Context.Provider>
  );
}
export const names: Record<string, string> = {
  chat: "सहायता चैट",
  academy: "सांकेतिक भाषा और ब्रेल",
  guides: "संसाधन पुस्तकालय",
  games: "सीखने के खेल",
  Home: "मुख्य पृष्ठ",
  "Support and mobility": "सहायता और यात्रा",
  "Education and career": "शिक्षा और करियर",
  Resources: "संसाधन",
  Account: "खाता",
  "Organization and admin": "संस्था और प्रशासन",
  dashboard: "डैशबोर्ड",
  match: "योजना और नौकरी खोजें",
  impact: "मेरा योगदान",
  opportunities: "अवसर",
  community: "समुदाय",
  ai: "AbilitiAI",
  marketplace: "दुकानों का बाज़ार",
  donate: "उपकरण दान करें",
  equipment: "सहायक उपकरण",
  assistance: "मदद माँगें",
  travel: "सुलभ यात्रा",
  map: "सुगम्यता का नक्शा",
  volunteers: "स्वयंसेवक",
  caregivers: "देखभाल में मदद",
  education: "कॉलेज और शिक्षा",
  jobs: "नौकरियाँ और इंटर्नशिप",
  learning: "सीखने की योजना",
  mentors: "मार्गदर्शन",
  schemes: "सरकारी योजनाएँ",
  scholarships: "छात्रवृत्तियाँ",
  events: "कार्यक्रम और शिविर",
  rights: "दिव्यांगजन अधिकार",
  tools: "सुगम्यता के साधन",
  saved: "सहेजे गए संसाधन",
  notifications: "सूचनाएँ",
  profile: "प्रोफ़ाइल",
  settings: "सुगम्यता सेटिंग्स",
  organizations: "संस्था पोर्टल",
  admin: "प्रशासन",
};
export const desc: Record<string, string> = {
  chat: "बोलकर या लिखकर सवाल पूछें और स्वयंसेवक खोजें।",
  academy: "भारतीय सांकेतिक भाषा के वीडियो देखें और ब्रेल सीखें।",
  guides: "सरकारी वेबसाइट, नौकरी, योजना के लेख और एआई साधन खोजें।",
  games: "बिना समय सीमा के ब्रेल और याददाश्त के खेल खेलें।",
  marketplace: "पावर व्हीलचेयर, एआई चश्मे और सपोर्ट बेल्ट देखें।",
  donate: "उपकरण दान करें और पिकअप तय करें।",
  equipment: "व्हीलचेयर, छड़ी और अन्य उपकरण किराए पर लें।",
  volunteers: "अपने आसपास के लोगों की मदद करें।",
  community: "सवाल पूछें और अपने अनुभव साझा करें।",
  education: "कॉलेज की फीस और प्रवेश की जानकारी लें।",
  jobs: "नौकरी और भर्ती के अवसर देखें।",
  schemes: "लाभ, पात्रता और आवेदन के तरीके जानें।",
  travel: "रेल यात्रा में सहायता और छूट की जानकारी।",
  scholarships: "पढ़ाई के लिए आर्थिक सहायता खोजें।",
  rights: "अपने अधिकार और शिकायत के विकल्प जानें।",
  assistance: "अपनी ज़रूरत के अनुसार मदद माँगें।",
  events: "नज़दीकी कार्यक्रमों में भाग लें।",
  match: "अपने लिए सही विकल्प चुनें।",
  impact: "अपनी पूरी हुई गतिविधियाँ देखें।",
};
const filters: Record<string, string> = {
  Topic: "विषय",
  Coverage: "क्षेत्र",
  "Study level": "शिक्षा स्तर",
  "Annual family income": "वार्षिक पारिवारिक आय",
  "All topics": "सभी विषय",
  Identity: "पहचान",
  Pension: "पेंशन",
  Equipment: "उपकरण",
  Scholarships: "छात्रवृत्ति",
  Training: "प्रशिक्षण",
  Travel: "यात्रा",
  Rights: "अधिकार",
  "All locations": "सभी स्थान",
  "National only": "केवल राष्ट्रीय",
  "Uttar Pradesh only": "केवल उत्तर प्रदेश",
  "All levels": "सभी स्तर",
  "Classes 9–10": "कक्षा 9–10",
  "Classes 11–12": "कक्षा 11–12",
  "Diploma or degree": "डिप्लोमा या डिग्री",
  Postgraduate: "स्नातकोत्तर",
  "Any income": "सभी आय वर्ग",
  "Up to ₹2.5 lakh": "₹2.5 लाख तक",
  "Above ₹2.5 to ₹8 lakh": "₹2.5 लाख से अधिक और ₹8 लाख तक",
  "Above ₹8 lakh": "₹8 लाख से अधिक",
  All: "सभी",
  "All sources": "सभी स्रोत",
  "Disability employment": "दिव्यांगजन रोजगार",
  "Employer listings": "नियोक्ता की नौकरियाँ",
  "Imported listings": "संकलित विज्ञापन",
  "Upcoming deadlines": "आगामी अंतिम तिथियाँ",
  "PwBD reservation": "दिव्यांगजन आरक्षण",
  "Career portals": "करियर पोर्टल",
  "Past deadlines": "बीत चुकी तारीखें",
  Government: "सरकारी",
  Apprenticeships: "प्रशिक्षु पद",
  "Private employers": "निजी नियोक्ता",
  "Rozgar Mela": "रोजगार मेला",
};
export const hindiFilter = (value: string) => filters[value] || value;

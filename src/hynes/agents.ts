import { rank } from "../support/guide";
export const agents = [
  {
    id: "career",
    name: ["Career coach", "करियर साथी"],
    sample: ["Remote jobs for an analyst", "घर से काम की नौकरी"],
    topics: ["work", "college"],
    action: [
      "Compare location and job requirements. Ask about accessible interviews before applying.",
      "स्थान और ज़रूरतें मिलाएँ। आवेदन से पहले सुलभ इंटरव्यू के बारे में पूछें।",
    ],
    url: "/match?jobs",
    link: ["Match my skills", "हुनर के अनुसार नौकरी"],
  },
  {
    id: "skills",
    name: ["Skills tutor", "कौशल शिक्षक"],
    sample: ["Learn screen reader testing", "स्क्रीन रीडर टेस्टिंग सीखें"],
    topics: ["skill"],
    action: [
      "Pick a role and solve one practice problem. Then try the project in your learning plan.",
      "एक भूमिका चुनें और अभ्यास करें। फिर अपनी पढ़ाई की योजना में प्रोजेक्ट आज़माएँ।",
    ],
    url: "/learning",
    link: ["Build a learning plan", "सीखने की योजना बनाएँ"],
  },
  {
    id: "benefits",
    name: ["Schemes guide", "योजना सहायक"],
    sample: ["Scholarships and UDID", "छात्रवृत्ति और यूडीआईडी"],
    topics: ["schemes", "identity", "fund"],
    action: [
      "Read the official notice before collecting documents. Use the screening tool only as a starting point.",
      "दस्तावेज़ जुटाने से पहले आधिकारिक सूचना पढ़ें। शुरुआती जाँच अंतिम निर्णय नहीं है।",
    ],
    url: "/match",
    link: ["Check scheme criteria", "योजना की शर्तें देखें"],
  },
  {
    id: "mobility",
    name: ["Equipment guide", "उपकरण साथी"],
    sample: ["Compare wheelchair options", "व्हीलचेयर की तुलना"],
    topics: ["equipment", "aid"],
    action: [
      "Check fit, pickup and returns with the provider. A category does not guarantee local stock.",
      "प्रदाता से माप, पिकअप और वापसी की जानकारी लें। श्रेणी दिखने पर भी स्टॉक की पुष्टि करें।",
    ],
    url: "/marketplace",
    link: ["Compare equipment", "उपकरणों की तुलना"],
  },
  {
    id: "travel",
    name: ["Travel planner", "यात्रा साथी"],
    sample: ["Railway concession and assistance", "रेल रियायत और सहायता"],
    topics: ["rail", "volunteer"],
    action: [
      "Confirm documents and station support before departure. This plan does not book travel or approve a concession.",
      "यात्रा से पहले दस्तावेज़ और स्टेशन सहायता की पुष्टि करें। यह योजना टिकट या रियायत मंज़ूर नहीं करती।",
    ],
    url: "/travel",
    link: ["Open travel guide", "यात्रा गाइड खोलें"],
  },
] as const;
export type Agent = (typeof agents)[number];
export function routeGoal(q: string, ids = rank(q)) {
  const exact = [
    /jobs?|resume|naukri|नौकरी|रोज़गार/i,
    /excel|html|braille|screen reader|learn|skills?|training|सीख|कौशल|ब्रेल|स्क्रीन रीडर/i,
    /udid|scholarship|pension|छात्रवृत्ति|पेंशन/i,
    /wheel ?chair|equipment|donate|व्हीलचेयर|उपकरण/i,
    /train\b|travel|rail|रेल|यात्रा/i,
  ];
  const match = agents.filter(
    (a, i) => exact[i].test(q) || a.topics.some((k) => ids.includes(k)),
  );
  return match;
}
export function terms(q: string) {
  return [
    ...new Set(
      q
        .toLowerCase()
        .replace(/घर से काम|वर्क फ्रॉम होम|work from home/g, "remote")
        .replace(/छात्रवृत्ति/g, "scholarship")
        .replace(/व्हीलचेयर/g, "wheelchair")
        .replace(/ब्रेल/g, "braille")
        .replace(/पेंशन/g, "pension")
        .match(/[a-z]{3,}/g) || [],
    ),
  ].filter(
    (x) =>
      ![
        "the",
        "and",
        "for",
        "options",
        "compare",
        "jobs",
        "job",
        "with",
        "want",
        "need",
        "help",
        "find",
        "please",
        "mein",
        "hai",
        "mujhe",
        "apply",
      ].includes(x),
  );
}
export function score(text: string, words: string[]) {
  return words.reduce((n, w) => n + Number(text.toLowerCase().includes(w)), 0);
}

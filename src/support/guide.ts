// Each example is a labelled query. Short character fragments tolerate spelling
// differences across transliterated Hindi and English without sending queries out.
export const topics = [
  [
    "trust",
    "digilocker|digi locker|verified member|verify my profile|profile verification|community badge|डिजिलॉकर|डिजी लॉकर|प्रोफ़ाइल सत्यापन|बैज|profile verify kaise kare",
    "Verify your profile",
    "प्रोफ़ाइल सत्यापित करें",
    "Sign in and open Profile verification. Check available methods. After verification, choose Show my community badge to display it on questions and replies. Never send an OTP or ID number in chat.",
    "लॉग इन करके प्रोफ़ाइल सत्यापन खोलें। उपलब्ध तरीके देखें। जाँच के बाद सवालों और जवाबों पर बैज दिखाने के लिए कम्युनिटी बैज दिखाएँ चुनें। चैट में ओटीपी या पहचान संख्या न भेजें।",
    "/profile",
    "",
    "",
  ],
  [
    "fund",
    "scholarship|scholarships|scholarship form|college fees|fees|tuition fees|financial aid for students|study grant|fees bharne ke paise|padhai ka kharcha|padhai ke liye paise|chatravriti|छात्रवृत्ति|फीस भरने|पढ़ाई के लिए आर्थिक मदद|स्कॉलरशिप|शिक्षा के लिए पैसे",
    "Find study funding",
    "पढ़ाई के लिए सहायता",
    "Choose your study level and family income. Compare the matching schemes, then check the current session and deadline on NSP.",
    "अपना शिक्षा स्तर और पारिवारिक आय चुनें। योजनाओं की तुलना करें और NSP पर सत्र और अंतिम तारीख जाँचें।",
    "/scholarships",
    "post",
    "NSP",
  ],
  [
    "identity",
    "udid|unique disability id|disability card|disability certificate|divyang certificate|viklang praman patra|divyang card|दिव्यांग प्रमाण पत्र|विकलांगता प्रमाणपत्र|यूडीआईडी|दिव्यांग कार्ड",
    "Apply for a UDID card",
    "यूडीआईडी कार्ड बनवाएँ",
    "Read the document checklist. Use the UDID portal to apply or track an existing application. Keep your ID number private.",
    "दस्तावेज़ों की सूची देखें। आवेदन या उसकी स्थिति के लिए यूडीआईडी पोर्टल खोलें। अपना पहचान नंबर यहाँ न लिखें।",
    "/schemes?guide=udid",
    "udid",
    "UDID",
  ],
  [
    "work",
    "jobs|job|internship|employment|work|remote work|work from home|vacancies|hiring|naukri|nokri|rozgar|ghar se kaam|kaam chahiye|नौकरी|रोजगार|भर्ती|घर से काम|इंटर्नशिप",
    "Explore jobs and internships",
    "नौकरियाँ और इंटर्नशिप देखें",
    "Filter roles by location or remote work. Open the employer’s notice to confirm accessibility and application dates. Save promising roles in your tracker.",
    "शहर या घर से काम का फ़िल्टर चुनें। नियोक्ता की सूचना में सुविधाएँ और तारीखें जाँचें। पसंद की नौकरी ट्रैकर में जोड़ें।",
    "/jobs?focus",
    "",
    "",
  ],
  [
    "equipment",
    "wheelchair|wheelchiar|wheel chair|white cane|blind stick|walker|crutches|hearing aid|assistive device|equipment|rent a chair|folding chair|बैसाखी|व्हीलचेयर|व्हील चेयर|छड़ी|वॉकर|उपकरण|सुनने की मशीन",
    "Borrow equipment",
    "उपकरण उधार लें",
    "Sign in to see member listings. Check the city, dates and pickup arrangements with the owner. Guest listings are examples.",
    "सदस्यों की लिस्टिंग देखने के लिए साइन इन करें। मालिक से शहर, तारीख और सामान लेने की जगह तय करें। गेस्ट लिस्टिंग उदाहरण हैं।",
    "/equipment",
    "",
    "",
  ],
  [
    "aid",
    "adip|free wheelchair|device subsidy|assistive device grant|muft upkaran|free hearing aid|मुफ्त व्हीलचेयर|निःशुल्क उपकरण|एडिप",
    "Check device assistance",
    "उपकरण सहायता जाँचें",
    "Compare the ADIP document checklist with your situation. Confirm whether applications are open with the agency before travelling.",
    "ADIP की दस्तावेज़ सूची देखें। जाने से पहले एजेंसी से पता करें कि आवेदन खुले हैं या नहीं।",
    "/schemes?adip",
    "adip",
    "ARJUN",
  ],
  [
    "rail",
    "railway|train|travel|rail concession|rail yatra|ticket discount|station|safar|यात्रा|ट्रेन|रेलवे|रेल रियायत|स्टेशन",
    "Plan rail travel",
    "रेल यात्रा की तैयारी करें",
    "Check the rail guide for concession documents. Confirm boarding assistance with your station before the trip.",
    "रियायत के दस्तावेज़ रेल गाइड में देखें। यात्रा से पहले स्टेशन से चढ़ने की सहायता की पुष्टि करें।",
    "/travel",
    "rail",
    "Railway ID",
  ],
  [
    "offer",
    "want to volunteer|become a volunteer|volunteer banna|स्वयंसेवक बनना|offer my time",
    "Offer your time",
    "स्वयंसेवक बनें",
    "Register your city, category and availability. A moderator reviews your application before you can accept a match.",
    "शहर, श्रेणी और उपलब्ध समय चुनें। आवेदन की समीक्षा के बाद आप अनुरोध स्वीकार कर सकते हैं।",
    "/volunteers",
    "",
    "",
  ],
  [
    "volunteer",
    "volunteer|someone to accompany me|someone to help|local helper|need an escort|saath chalne|sath chale|kisi ki madad|स्वयंसेवक|साथ चले|साथ जाने|किसी की मदद",
    "Request planned assistance",
    "पहले से सहायता माँगें",
    "Sign in and choose a city, date and time slot. Check for acceptance before making plans. This service cannot dispatch emergency help.",
    "साइन इन करके शहर, तारीख और समय चुनें। योजना बनाने से पहले स्वीकृति जाँचें। यह आपातकालीन सेवा नहीं है।",
    "/assistance",
    "",
    "",
  ],
  [
    "college",
    "college|university|admission|engineering institute|accessible campus|hostel|कॉलेज|प्रवेश|विश्वविद्यालय|हॉस्टल",
    "Compare colleges",
    "कॉलेजों की तुलना करें",
    "Shortlist campuses. Ask the admissions office about accessible classrooms, hostels and current fees before applying.",
    "कॉलेज चुनें। आवेदन से पहले प्रवेश कार्यालय से कक्षाओं, हॉस्टल की सुलभता और फ़ीस की जानकारी लें।",
    "/education",
    "",
    "",
  ],
  [
    "skill",
    "training|learn skills|skill development|pm daksh|course|kaushal|प्रशिक्षण|कोर्स|कौशल|हुनर",
    "Find skill training",
    "कौशल प्रशिक्षण खोजें",
    "Check the PM-DAKSH guide, then confirm the training centre, available batches and entry criteria on the portal.",
    "PM-DAKSH गाइड देखें। पोर्टल पर प्रशिक्षण केंद्र, बैच और पात्रता की पुष्टि करें।",
    "/schemes?guide=skill",
    "skill",
    "PM-DAKSH",
  ],
  [
    "schemes",
    "scheme|yojana|government benefits|sarkari madad|योजना|सरकारी सहायता|पेंशन|pension",
    "Compare government schemes",
    "सरकारी योजनाएँ देखें",
    "Choose a topic and check the region. Read the eligibility and document list on the official site before applying.",
    "विषय और क्षेत्र चुनें। आवेदन से पहले आधिकारिक वेबसाइट पर पात्रता और दस्तावेज़ जाँचें।",
    "/schemes",
    "",
    "",
  ],
] as const;
const ignored = new Set(
  "how can you need for get what want with the from and where find help me hai hain mujhe chahiye mein liye aur kaise kare kya nahi mera मेरी मुझे लिए में और कैसे क्या चाहिए करें मदद".split(
    " ",
  ),
);
function features(input: string) {
  const out = new Set<string>();
  for (const w of input
    .normalize("NFC")
    .toLowerCase()
    .split(/[^\p{L}\p{M}\d]+/u)) {
    if (w.length < 3 || ignored.has(w)) continue;
    const word = "^" + w + "$";
    out.add(word);
    for (let i = 0; i + 3 <= word.length; i++) out.add(word.slice(i, i + 3));
  }
  return [...out];
}
const examples = topics.flatMap((t) =>
  t[1].split("|").map((q) => ({ id: t[0], f: features(q) })),
);
const freq = new Map<string, number>();
for (const { f } of examples)
  for (const x of f) freq.set(x, (freq.get(x) || 0) + 1);
const weight = (x: string) =>
  Math.log(1 + examples.length / (freq.get(x) || 1));
export function rank(input: string) {
  const q = new Set(features(input)),
    scores = new Map<string, number>();
  for (const { id, f } of examples) {
    let total = 0,
      hit = 0;
    for (const x of f) {
      const w = weight(x);
      total += w;
      if (q.has(x)) hit += w;
    }
    const score = hit / total;
    if (score >= 0.64)
      scores.set(
        id,
        Math.max(scores.get(id) || 0, score + Math.min(f.length, 22) * 0.006),
      );
  }
  if (
    /\b(?:to volunteer|become a volunteer|volunteer banna|offer my time)\b|स्वयंसेवक बन/iu.test(
      input,
    )
  ) {
    scores.delete("volunteer");
    scores.set("offer", 1.2);
  } else scores.delete("offer");
  return [...scores]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);
}

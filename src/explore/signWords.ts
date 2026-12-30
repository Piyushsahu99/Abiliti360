import { distance } from "./vendor/fastest-levenshtein/mod.js";

export const groups = [
  ["Everyday", "रोज़मर्रा"],
  ["Travel", "यात्रा"],
  ["Learning", "पढ़ाई"],
  ["Work", "काम"],
] as const;

// Editorial text prompts. No claim that a phrase maps to a single ISL sign.
export const cards: [number, string, string, string, string, string][] = [
  [0,"Help","मदद","madad sahayata सहायता","I need help. Can you write to me?","मुझे मदद चाहिए। क्या आप लिखकर बता सकते हैं?"],
  [0,"Water","पानी","paani pani jal जल","Where can I get drinking water?","पीने का पानी कहाँ मिलेगा?"],
  [0,"Toilet","शौचालय","bathroom washroom shauchalay","Where is the accessible toilet?","सुलभ शौचालय कहाँ है?"],
  [0,"Write","लिखना","likhna likho लिखें","Please write the instructions down.","कृपया निर्देश लिख दें।"],
  [0,"Repeat","दोहराना","dobara fir दोबारा","Please repeat that more slowly.","कृपया धीरे से दोबारा बताइए।"],
  [0,"Thank you","धन्यवाद","thanks dhanyavaad shukriya शुक्रिया","Thank you for your time.","समय देने के लिए धन्यवाद।"],
  [1,"Train","रेलगाड़ी","rail train रेल ट्रेन","Please show me the platform number.","कृपया मुझे प्लेटफ़ॉर्म नंबर दिखाएँ।"],
  [1,"Bus","बस","bus stop","Where does this bus stop?","यह बस कहाँ रुकती है?"],
  [1,"Ticket","टिकट","tikat","Where is the ticket counter?","टिकट काउंटर कहाँ है?"],
  [1,"Wheelchair","व्हीलचेयर","wheel chair pahiya कुर्सी","Where can I borrow a wheelchair?","मुझे कुछ समय के लिए व्हीलचेयर कहाँ मिलेगी?"],
  [1,"Lift","लिफ्ट","elevator lift लिफ़्ट","Please show me the way to the lift.","कृपया मुझे लिफ्ट का रास्ता दिखाएँ।"],
  [1,"Hospital","अस्पताल","aspatal hospital","Please show me the hospital entrance.","कृपया अस्पताल का प्रवेश द्वार दिखाएँ।"],
  [2,"Exam","परीक्षा","pariksha exam paper","Please show me the exam room.","कृपया मुझे परीक्षा कक्ष दिखाएँ।"],
  [2,"Teacher","शिक्षक","teacher adhyapak अध्यापक","May I ask the teacher a question?","क्या मैं शिक्षक से एक सवाल पूछ सकता हूँ?"],
  [2,"Book","किताब","kitab kitaab pustak पुस्तक","Is this book available in an accessible format?","क्या यह किताब सुलभ प्रारूप में उपलब्ध है?"],
  [2,"Class","कक्षा","kaksha classroom","Please send the class notes in text.","कृपया कक्षा के नोट्स टेक्स्ट में भेजें।"],
  [2,"Interpreter","दुभाषिया","interpreter dubhashiya isl","Is an Indian Sign Language interpreter available?","क्या भारतीय सांकेतिक भाषा का दुभाषिया उपलब्ध है?"],
  [2,"College","कॉलेज","college mahavidyalaya महाविद्यालय","Where is the college office?","कॉलेज का कार्यालय कहाँ है?"],
  [3,"Interview","साक्षात्कार","interview इंटरव्यू","Can we use live captions for the interview?","क्या इंटरव्यू में लाइव कैप्शन इस्तेमाल कर सकते हैं?"],
  [3,"Job","नौकरी","job naukri kaam काम","Please share the job description in writing.","कृपया नौकरी का विवरण लिखकर दें।"],
  [3,"Meeting","बैठक","meeting baithak मीटिंग","Please share the meeting agenda in advance.","कृपया बैठक के विषय पहले भेजें।"],
  [3,"Time","समय","time samay waqt","Please confirm the time in writing.","कृपया समय लिखकर पक्का कर दें।"],
  [3,"Email","ईमेल","mail email","Could you email me the details?","क्या आप जानकारी ईमेल से भेज सकते हैं?"],
  [3,"Break","विराम","break rest aaram आराम","Can we take a short break?","क्या हम थोड़ा विराम ले सकते हैं?"],
];

export function findCards(input: string, group: number) {
  const q = input.trim().toLowerCase().normalize("NFC").replace(/\s+/g, " ");
  const inGroup = cards.filter(c => group === -1 || group === c[0]);
  const words = (c: typeof cards[number]) => [c[1], c[2], c[3]].join(" ").toLowerCase().normalize("NFC");
  const matches = inGroup.filter(c => words(c).includes(q));
  if (matches.length || q.length < 4 || q.length > 20) return { matches, suggested: false };
  const nearby = inGroup.filter(c => words(c).split(" ").some(w => distance(w, q) <= (q.length >= 8 ? 2 : 1)));
  return { matches: nearby, suggested: nearby.length > 0 };
}

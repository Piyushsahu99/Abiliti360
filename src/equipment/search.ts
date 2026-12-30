// Shared by the practice catalogue and real listings. Match all words in any order.
const keywords: Record<string, string> = {
  chair: "wheelchair व्हीलचेयर व्हील चेयर पहिया कुर्सी",
  power: "electric motorized automatic wheelchair इलेक्ट्रिक व्हीलचेयर व्हील चेयर",
  scooter: "knee walker ortho recovery घुटना स्कूटर",
  rollator: "walker ortho recovery पहिए वाला वॉकर",
  bed: "hospital bed ortho recovery अस्पताल बेड बिस्तर",
  walker: "वॉकर चलने सहारा",
  cane: "blind stick छड़ी सफेद छड़ी",
  crutch: "crutch बैसाखी",
  ramp: "रैंप रैम्प",
  hearing: "कान मशीन श्रवण यंत्र",
  stretcher: "स्ट्रेचर",
  neck: "neck belt गर्दन बेल्ट कॉलर",
  lumbar: "back belt कमर पेटी बेल्ट",
  back: "back belt पीठ बेल्ट",
  knee: "ligament brace ACL ortho घुटना घुटने बेल्ट",
  wrist: "कलाई पट्टी",
  commode: "कमोड नहाने कुर्सी",
  transfer: "ट्रांसफर लिफ्ट",
  glasses: "smart चश्मा",
  braille: "ब्रेल",
  display: "ब्रेल डिस्प्ले",
  magnifier: "आवर्धक लेंस",
  board: "संचार बोर्ड",
  switch: "स्विच",
  keyboard: "कीबोर्ड",
  alert: "अलार्म",
  rail: "पकड़ हैंडल",
  seat: "टॉयलेट सीट",
  cushion: "कुशन गद्दी",
  clock: "घड़ी",
  loop: "श्रवण लूप",
  cutlery: "चम्मच",
};
const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/कानपुर/g, "kanpur")
    .replace(/लखनऊ/g, "lucknow")
    .replace(/उन्नाव/g, "unnao")
    .replace(/wheel[ -]+chair/g, "wheelchair")
    .replace(/[\s,।/]+/g, " ")
    .trim();
export function equipmentSearch(input: string) {
  const words = normalize(input).split(" ").filter(Boolean);
  return (shape: string, ...fields: string[]) => {
    if (!words.length) return true;
    const content = normalize([...fields, keywords[shape] ?? ""].join(" "));
    return words.every((word) => content.includes(word));
  };
}

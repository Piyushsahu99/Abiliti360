// Extract complete lines locally. Do not infer eligibility from personal details.
export function noticeHighlights(text: string, hi: boolean) {
  const sections = [
    [
      "Dates",
      "तारीखें",
      /deadline|last date|apply by|closes? on|closing date|अंतिम तिथि|आखिरी तारीख|अंतिम तारीख/i,
    ],
    [
      "Who can apply",
      "पात्रता",
      /eligib|who can|applicants must|पात्र|योग्यता|आयु सीमा/i,
    ],
    [
      "Documents",
      "दस्तावेज़",
      /documents?|certificates?|attach|proof of|दस्तावेज|प्रमाण|संलग्न/i,
    ],
    [
      "How to apply",
      "आवेदन",
      /submit|apply online|applications? (via|through)|आवेदन करें|जमा करें/i,
    ],
  ] as const;
  const lines = text
    .split(/\n+|(?<=[।!?])\s*|(?<=\.)\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const result: string[] = [];
  const used = new Set<string>();
  for (const [en, hindi, pattern] of sections) {
    const match = lines.find(
      (line) => !used.has(line) && pattern.test(line) && line.length <= 320,
    );
    if (match) {
      result.push((hi ? hindi : en) + " — " + match);
      used.add(match);
    }
  }
  if (!result.length)
    return hi
      ? "तारीख या आवेदन की जानकारी नहीं मिली। मूल सूचना में पात्रता, अंतिम तिथि और ज़रूरी दस्तावेज़ जाँचें।"
      : "No matching lines found. Check the original for eligibility, deadlines and documents.";
  return (
    result.join("\n") +
    "\n" +
    (hi
      ? "ये चुनी हुई पंक्तियाँ हैं। सभी शर्तें मूल सूचना में जाँचें।"
      : "These are selected lines. Check all conditions in the original notice.")
  );
}

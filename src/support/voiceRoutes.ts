// Only explicit commands can open a public page. Never treat replies as commands.
const destinations: [RegExp, string][] = [
  [/^(?:hynes|hines|हाइन्स|हाइंस)$/, "/ai?agent=hynes"],
  [/^(?:wheel ?chairs?|equipment|व्हीलचेयर|व्हील चेयर|उपकरण)$/, "/equipment"],
  [/^(?:jobs?|naukri|नौकरी|नौकरियाँ|रोज़गार)$/, "/jobs"],
  [/^(?:scholarships?|छात्रवृत्ति)$/, "/scholarships"],
  [/^(?:schemes?|योजना|योजनाएं|योजनाएँ)$/, "/schemes"],
  [/^(?:travel|railway|यात्रा|रेलवे)$/, "/travel"],
  [/^(?:dashboard|डैशबोर्ड)$/, "/dashboard"],
  [/^(?:chat|support chat|चैट)$/, "/chat"],
  [/^(?:community|समुदाय)$/, "/community"],
  [/^(?:my matches|matches|मेरे सुझाव)$/, "/match"],
];
export function voiceRoute(value: string) {
  const command = value
    .toLowerCase()
    .replace(/[.!?।]+$/u, "")
    .replace(/^(avi|अवि)[, ]+/u, "")
    .trim();
  const target =
    command.match(
      /^(?:open|go to|take me to) (?:the )?(.+?)(?: section| page)?$/u,
    )?.[1] ??
    command.match(
      /^(?:mujhe |मुझे )?(.+?)(?: section| सेक्शन| पेज)? (?:kholo|खोलें|खोलो|mein le chalo|में ले चलो)$/u,
    )?.[1];
  return target && destinations.find(([pattern]) => pattern.test(target))?.[1];
}

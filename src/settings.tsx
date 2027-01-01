import { useLang } from "./language";
import { useLayoutEffect, useRef, useState } from "react";
const options = {
  theme: ["Light", "Dark", "High contrast"],
  size: ["100%", "125%", "150%", "200%"],
  layout: ["Standard", "Spacious"],
  motion: ["System", "Reduced"],
};
const labels = {
  theme: "Colour theme",
  size: "Text size",
  layout: "Reading layout",
  motion: "Motion",
};
type Key = keyof typeof options;
const keys = Object.keys(options) as Key[];
const defaults = {
  theme: "Light",
  size: "100%",
  layout: "Standard",
  motion: "System",
};
const key = "abiliti360.reading.v1";
export function useSettings() {
  const { t } = useLang();
  const modes: Record<string, string> = {
    Light: "हल्का",
    Dark: "गहरा",
    "High contrast": "उच्च कंट्रास्ट",
    Standard: "सामान्य",
    Spacious: "ज़्यादा दूरी",
    System: "सिस्टम",
    Reduced: "कम",
  };
  const [prefs, set] = useState(() => {
    const result = { ...defaults };
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      for (const k of keys)
        if (options[k].includes(saved[k])) result[k] = saved[k];
    } catch {}
    return result;
  });
  const [failed, error] = useState(false);
  const origin = useRef<HTMLSelectElement | null>(null);
  useLayoutEffect(() => {
    const el = document.documentElement;
    el.style.fontSize = prefs.size;
    Object.assign(el.dataset, prefs);
    const control = origin.current;
    origin.current = null;
    if (control?.isConnected) {
      control.focus({preventScroll:true});
      control.scrollIntoView({block:"nearest"});
    }
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
      error(false);
    } catch {
      error(true);
    }
  }, [prefs]);
  return (
    <div className="settings">
      <p role="status">
        {failed
          ? "Storage unavailable. Changes apply to this page only."
          : t(
              "Changes are saved automatically in this browser.",
              "बदलाव इस ब्राउज़र में अपने आप सहेजे जाते हैं।",
            )}
      </p>
      {keys.map((k) => (
        <label key={k}>
          {t(
            labels[k],
            {
              theme: "रंग",
              size: "अक्षर का आकार",
              layout: "पढ़ने का लेआउट",
              motion: "गति",
            }[k],
          )}
          <select
            value={prefs[k]}
            onChange={(e) => {
              origin.current = e.currentTarget;
              set({ ...prefs, [k]: e.target.value });
            }}
          >
            {options[k].map((v) => (
              <option key={v} value={v}>
                {t(v, modes[v] || v)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button className="secondary" onClick={() => set(defaults)}>
        {t("Reset preferences", "मूल सेटिंग्स लौटाएँ")}
      </button>
    </div>
  );
}

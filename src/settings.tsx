import { useEffect, useState } from "react";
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
const key = "ability360.reading.v1";
export function useSettings() {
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
  useEffect(() => {
    const el = document.documentElement;
    el.style.fontSize = prefs.size;
    Object.assign(el.dataset, prefs);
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
          : "Changes are saved automatically in this browser."}
      </p>
      {keys.map((k) => (
        <label key={k}>
          {labels[k]}
          <select
            value={prefs[k]}
            onChange={(e) => set({ ...prefs, [k]: e.target.value })}
          >
            {options[k].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      ))}
      <button className="secondary" onClick={() => set(defaults)}>
        Reset preferences
      </button>
    </div>
  );
}

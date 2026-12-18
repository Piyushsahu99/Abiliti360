import { useCopy } from "../copy";
import { useLang } from "../language";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { kinds } from "../hub";
import { type Resource } from "../resources/catalog";

export const guideUrl = (r: Resource) =>
  (r.category === "Scholarships" ? "/scholarships" : "/schemes") +
  "?guide=" +
  r.id;
export const windows = [1, 3, 7, 14, 30];
export const cities = ["Anywhere", "Kanpur", "Lucknow", "Remote"];
type Mark = { url: string; title: string; date?: string };
type Model = {
  name: string;
  city: string;
  topics: string[];
  days: number;
  saved: Mark[];
  read: string[];
};
const blank: Model = {
  name: "",
  city: cities[0],
  topics: [],
  days: 7,
  saved: [],
  read: [],
};
const key = "abiliti360.account.v1";
function load() {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { data: blank, failed: false };
    const d: Model = JSON.parse(raw);
    if (
      typeof d.name === "string" &&
      d.name.length <= 36 &&
      cities.includes(d.city) &&
      windows.includes(d.days) &&
      Array.isArray(d.topics) &&
      d.topics.every((t) => kinds.includes(t)) &&
      Array.isArray(d.saved) &&
      d.saved.every(
        (m) =>
          typeof m.url === "string" &&
          typeof m.title === "string" &&
          (!m.date || /^\d{4}-\d{2}-\d{2}$/.test(m.date)),
      ) &&
      Array.isArray(d.read) &&
      d.read.every((s) => typeof s === "string")
    )
      return { data: d, failed: false };
  } catch {}
  return { data: blank, failed: true };
}
function useStore() {
  const [{ data, failed }, set] = useState(load);
  const [message, say] = useState("");
  function update(patch: Partial<Model>, notice: string) {
    const next = { ...data, ...patch };
    try {
      if (failed) throw Error();
      localStorage.setItem(key, JSON.stringify(next));
      set({ data: next, failed: false });
      say(notice);
    } catch {
      say("Could not save changes. Check browser storage.");
    }
  }
  function toggle(url: string, title: string) {
    const saved = data.saved.some((m) => m.url === url);
    update(
      {
        saved: saved
          ? data.saved.filter((m) => m.url !== url)
          : [{ url, title }, ...data.saved],
        read: data.read.filter((k) => !k.startsWith(url + "|")),
      },
      saved ? "Removed from saved resources." : "Saved on this device.",
    );
  }
  return { data, update, toggle, message, failed, say };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export const useAccount = () => useContext(Context)!;
export function AccountProvider({ children }: { children: ReactNode }) {
  const state = useStore();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function Save({ url, title }: { url: string; title: string }) {
  const copy = useCopy();

  const { t } = useLang();
  const { data, toggle, failed, message } = useAccount();
  const saved = data.saved.some((m) => m.url === url);
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <div className="bookmarkControl">
      <button
        type="button"
        className="secondary"
        aria-label={
          (saved ? t("Saved · ", "सहेजा गया · ") : t("Save · ", "सहेजें · ")) +
          title
        }
        aria-pressed={saved}
        onClick={() => toggle(url, title)}
      >
        <Icon size={17} />
        {saved ? t("Saved", "सहेजा गया") : t("Save", "सहेजें")}
      </button>
      {failed || message.startsWith("Could not") ? (
        <small>{copy("Storage unavailable. Changes paused.")}</small>
      ) : null}
    </div>
  );
}

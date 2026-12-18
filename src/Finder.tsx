import { useLang, names, desc } from "./language";
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";
import { items } from "./modules";

const aliases: Record<string, string> = {
  chat: "chatbot support help human bot सहायता चैट",
  academy: "isl sign language video braille braile learning ब्रेल वीडियो संकेत",
  guides:
    "government websites pwd portals blogs jobs schemes ai tools articles सरकारी वेबसाइट ब्लॉग एआई",
  games: "game quiz memory braille खेल ब्रेल",
  tools: "speak read aloud speech hindi show message text आवाज हिन्दी",
  donate: "second life donation charity pickup give equipment दान",
  marketplace:
    "power wheelchair shop buy ai glasses belt neck back braces ALIMCO खरीदें",
  equipment: "wheelchair walker hearing aid crutches cane mobility",
  caregivers: "family carer shared checklist",
  jobs: "employment work career internship naukri",
  scholarships: "fees funding scholarship financial aid",
  assistance: "help support madad",
  schemes: "benefits pension government",
  travel: "train transport railway",
  settings: "font size text dark contrast",
};
export default function Finder({ close }: { close: () => void }) {
  const { t } = useLang();
  const [query, change] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = items.filter(([id, name, , desc]) =>
    terms.every((term) =>
      [name, desc, aliases[id], names[id]]
        .join(" ")
        .toLowerCase()
        .includes(term),
    ),
  );
  return (
    <div className="finder">
      <label>
        <Search size={20} aria-hidden />
        <input
          type="search"
          ref={input}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.nativeEvent.isComposing &&
              query.trim()
            )
              first.current?.click();
          }}
          aria-label={t("Find a service", "सेवा खोजें")}
          placeholder={t(
            "Try wheelchair, jobs or travel",
            "योजना, नौकरी या यात्रा",
          )}
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <p role="status">
        {matches.length
          ? matches.length === 1
            ? t("1 service", "1 सेवा")
            : matches.length + t(" services", " सेवाएँ")
          : t(
              "No matches. Try another word or clear your search.",
              "कोई परिणाम नहीं। दूसरा शब्द आज़माएँ।",
            )}
      </p>
      {matches.map(([id, name, Icon, description], index) => (
        <Link
          ref={index === 0 ? first : undefined}
          key={id}
          to={"/" + id}
          onClick={close}
        >
          <Icon aria-hidden />
          <span>
            <strong>{t(name, names[id])}</strong>
            <small>{t(description, desc[id] || names[id])}</small>
          </span>
          <ArrowUpRight size={18} aria-hidden />
        </Link>
      ))}
    </div>
  );
}

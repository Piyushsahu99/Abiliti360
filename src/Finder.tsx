import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Search } from "lucide-react";
import { items } from "./modules";

const aliases: Record<string, string> = {
  tools: "speak read aloud speech hindi show message text आवाज हिन्दी",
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
  const [query, change] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = items.filter(([id, name, , desc]) =>
    terms.every((term) =>
      [name, desc, aliases[id]].join(" ").toLowerCase().includes(term),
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
          aria-label="Find a service"
          placeholder="Try wheelchair, jobs or travel"
          value={query}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <p role="status">
        {matches.length
          ? matches.length === 1
            ? "1 service"
            : matches.length + " services"
          : "No matches. Try another word or clear your search."}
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
            <strong>{name}</strong>
            <small>{description}</small>
          </span>
          <ArrowUpRight size={18} aria-hidden />
        </Link>
      ))}
    </div>
  );
}

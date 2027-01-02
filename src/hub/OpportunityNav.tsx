import { Link } from "react-router-dom";
import { useLang } from "../language";

export function OpportunityNav({ current }: { current: "all" | "jobs" | "skills" | "schemes" }) {
  const { t } = useLang();
  return (
    <nav className="opportunityNav" aria-label={t("Opportunity tools", "अवसर खोजने के विकल्प")}>
      {([
        ["all", "/opportunities", "All opportunities", "सभी अवसर"],
        ["jobs", "/jobs", "Jobs & applications", "नौकरियाँ और आवेदन"],
        ["skills", "/match?jobs", "Match my skills", "कौशल के अनुसार नौकरियाँ"],
        ["schemes", "/match", "Check scheme eligibility", "योजना की पात्रता जाँचें"],
      ] as const).map(([id, path, en, hi]) => (
        <Link key={id} to={path} aria-current={id === current ? "page" : undefined}
          className={id === current ? "primary" : "secondary"}>{t(en, hi)}</Link>
      ))}
    </nav>
  );
}

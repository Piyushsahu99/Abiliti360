import { useCopy } from "../copy";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { resources } from "../resources/catalog";
import { topics } from "./guide";

export function Plan({ ids, hi }: { ids: string[]; hi: boolean }) {
  const copy = useCopy();

  return (
    <section className="ai-plan" aria-labelledby="plan-heading">
      <h2 id="plan-heading">{hi ? "आपके अगले कदम" : copy("Your next steps")}</h2>
      {ids.map((id, i) => {
        const item = topics.find((row) => row[0] === id);
        if (!item) return null;
        const [, , title, hTitle, step, hStep, path, source, portal] = item;
        const url = resources.find((r) => r.id === source)?.action[1];
        return (
          <article key={id} className="helpBox">
            <span className="ai-num" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3>{hi ? hTitle : title}</h3>
              <p>{hi ? hStep : step}</p>
              <div className="actions">
                <Link to={path}>
                  {hi ? "खोलें" : copy("Explore")}{" "}
                  <span className="sr-only">{hi ? hTitle : title}</span>{" "}
                  <ArrowRight size={16} />
                </Link>
                {url && (
                  <a href={url}>
                    {portal} {hi ? "पोर्टल" : copy("portal")}{" "}
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

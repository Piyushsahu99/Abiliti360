import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { resources, reviewed } from "../resources/catalog";
import { SaveGuide } from "./Explore";
import { Search, Volume2 } from "lucide-react";

const topics: Record<string, [string, string]> = {
  Identity: ["id udid certificate identity", "दिव्यांग प्रमाण पत्र पहचान यूडीआईडी"],
  Pension: ["pension income", "पेंशन आय"],
  Equipment: [
    "aid aids wheelchair walker cane equipment adip",
    "उपकरण व्हीलचेयर बैसाखी छड़ी",
  ],
  Scholarships: ["scholarship scholarships fees tuition", "छात्रवृत्ति फीस पढ़ाई"],
  Training: ["skills training course", "कौशल प्रशिक्षण"],
  Travel: [
    "rail railway travel train journey concession",
    "रेल यात्रा ट्रेन रियायत",
  ],
  Rights: ["rights complaint legal grievance", "अधिकार शिकायत कानूनी"],
};
const examples = ["wheelchair", "railway", "छात्रवृत्ति", "पेंशन"];
export function Help() {
  const [query, set] = useState(""),
    [hindi, translate] = useState(false);
  const terms = Array.from(
    new Set(query.toLowerCase().match(/[\p{L}\p{M}0-9]+/gu) ?? []),
  ).filter(
    (t) =>
      t.length > 1 &&
      ![
        "how",
        "the",
        "for",
        "can",
        "need",
        "and",
        "with",
        "from",
        "to",
        "me",
        "is",
        "in",
        "my",
        "of",
        "क्या",
        "है",
        "की",
        "को",
        "के",
        "में",
        "से",
        "एक",
      ].includes(t),
  );
  const matches = resources
    .map((r) => {
      const keywords = topics[r.category].join(" ").split(" ");
      const title = r.title.toLowerCase().split(/[^a-z0-9]+/);
      const hits = terms.filter(
        (t) => keywords.includes(t) || title.includes(t),
      );
      return {
        r,
        hits,
        score: hits.length + hits.filter((t) => title.includes(t)).length,
      };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  return (
    <div className="services">
      <span className="badge">On-device guide finder</span>
      <h1>AbilitiAI</h1>
      <p>
        Search reviewed guides using English or Hindi keywords. Matches come
        from the local catalogue. They cannot confirm eligibility, live
        availability or medical suitability.
      </p>
      <section className="finder">
        <label>
          <input
            type="checkbox"
            checked={hindi}
            onChange={() => translate(!hindi)}
          />{" "}
          <span lang="hi">हिन्दी में निर्देश</span> · Hindi instructions
        </label>
        <label lang={hindi ? "hi" : "en"}>
          {hindi
            ? "आपको किस विषय पर मदद चाहिए?"
            : "What do you need help with?"}
          <input
            type="search"
            value={query}
            maxLength={160}
            onChange={(e) => set(e.target.value)}
            autoComplete="off"
          />
        </label>
        <p lang={hindi ? "hi" : "en"}>
          {hindi
            ? "निजी जानकारी न लिखें। सुझाव अंग्रेज़ी में हैं।"
            : "Leave out personal information. Source summaries are in English."}
        </p>
        <div className="actions">
          {examples.map((s) => (
            <button
              key={s}
              lang={/[a-z]/.test(s) ? "en" : "hi"}
              className="secondary"
              onClick={() => set(s)}
            >
              <Search size={16} />
              {s}
            </button>
          ))}
        </div>
      </section>
      <p role="status" lang={hindi ? "hi" : "en"}>
        {query.trim()
          ? matches.length
            ? hindi
              ? matches.length + " सुझाव"
              : matches.length + " matching guides"
            : hindi
              ? "कोई मेल नहीं मिला। दूसरा शब्द आज़माएँ।"
              : "No reviewed match. Try another keyword or browse all guides."
          : ""}
      </p>
      <Link className="plain" to="/schemes">
        Browse all guides
      </Link>
      <div className="guideGrid">
        {matches.map(({ r, hits }) => (
          <article className="guide" key={r.id}>
            <span className="badge">Matched · {hits.join(", ")}</span>
            <h2>{r.title}</h2>
            <p>{r.benefit}</p>
            {r.warning && <p>{r.warning}</p>}
            <p>Reviewed {reviewed}</p>
            <div className="actions">
              <a className="plain" href={r.sources[0][1]}>
                {r.sources[0][0]} ↗
              </a>
              <SaveGuide id={r.id} name={r.title} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function Tools() {
  const [text, set] = useState(""),
    [msg, say] = useState(""),
    [lang, choose] = useState("en"),
    [large, resize] = useState(false);
  const synth = window.speechSynthesis;
  useEffect(() => () => synth?.cancel(), [synth]);
  function clear() {
    synth?.cancel();
    set("");
    say("");
  }
  function speak() {
    const voice = synth
      ?.getVoices()
      .find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));
    if (!voice) {
      say(
        "No on-device voice found for this language. Use the reading view or your screen reader.",
      );
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    u.onstart = () => say("Reading aloud.");
    u.onend = () => say("Reading finished.");
    u.onerror = () => say("Reading stopped or unavailable.");
    synth.speak(u);
  }
  return (
    <div className="services">
      <span className="badge">Private reading view</span>
      <h1>Accessibility Tools</h1>
      <p>
        Try short plain text in Hindi or English. The reader does not upload or
        save text. Avoid personal documents on a shared device.
      </p>
      <section className="guide">
        <label>
          Open a UTF-8 text file (.txt, up to 32 KB)
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={async (e) => {
              const input = e.currentTarget,
                file = input.files?.[0];
              input.value = "";
              if (!file) return;
              clear();
              if (
                file.size > 32768 ||
                !file.name.toLowerCase().endsWith(".txt")
              )
                return say("Choose a .txt file up to 32 KB.");
              try {
                const body = new TextDecoder("utf-8", { fatal: true }).decode(
                  await file.arrayBuffer(),
                );
                if (body.includes("\0")) throw Error();
                set(body);
                say("Text opened.");
              } catch {
                say("Cannot read this file. Choose UTF-8 plain text.");
              }
            }}
          />
        </label>
        <label>
          Reading language
          <select
            value={lang}
            onChange={(e) => {
              synth?.cancel();
              choose(e.target.value);
            }}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </label>
        <label>
          Text to read
          <textarea
            rows={5}
            spellCheck={false}
            maxLength={32768}
            lang={lang}
            value={text}
            onChange={(e) => {
              synth?.cancel();
              set(e.target.value);
              say("");
            }}
          />
        </label>
        <div className="actions">
          <button className="primary" disabled={!text.trim()} onClick={speak}>
            <Volume2 />
            Read aloud
          </button>
          <button
            className="secondary"
            onClick={() => {
              synth?.cancel();
              say("Stopped.");
            }}
          >
            Stop
          </button>
          <button className="secondary" onClick={clear}>
            Clear text
          </button>
        </div>
        <p role="status">{msg}</p>
        <label>
          <input
            type="checkbox"
            checked={large}
            onChange={() => resize(!large)}
          />
          Large print
        </label>
      </section>
      {text && (
        <section className="guide">
          <h2>Reading view</h2>
          <p
            lang={lang}
            style={{
              whiteSpace: "pre-wrap",
              fontSize: large ? "1.65rem" : "1.15rem",
              lineHeight: 1.9,
            }}
          >
            {text}
          </p>
        </section>
      )}
    </div>
  );
}

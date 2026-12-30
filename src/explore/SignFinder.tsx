import { useState } from "react";
import { ExternalLink, MessagesSquare } from "lucide-react";
import { useLang } from "../language";
import { findCards, groups } from "./signWords";
import "./signFinder.css";

export function SignFinder() {
  const { t, hi } = useLang();
  const [query, type] = useState("");
  const [group, choose] = useState(0);
  const [selected, pick] = useState("");
  const { matches, suggested } = findCards(query, group);
  const current = matches.find(c => c[1] === selected);
  return <section className="exBox signFinder" aria-labelledby="sfHeading">
    <h2 id="sfHeading"><MessagesSquare aria-hidden /> {t("Find a sign or show a message","संकेत खोजें या संदेश दिखाएँ")}</h2>
    <p>{t("Choose a word to show a bilingual message or search the official ISLRTC YouTube channel. These cards are text aids, not sign translations.","शब्द चुनकर दो भाषाओं में संदेश दिखाएँ या ISLRTC के आधिकारिक YouTube चैनल पर खोजें। ये लिखित संदेश हैं, संकेतों का अनुवाद नहीं।")}</p>
    <label>{t("Search 24 words","24 शब्दों में खोजें")}
      <input type="search" value={query} maxLength={48} autoComplete="off" placeholder="Water, paani, पानी" onChange={e=>{type(e.target.value);choose(-1);pick("");}} />
    </label>
    <div className="sfTopics" role="group" aria-label={t("Word groups","शब्द समूह")}>
      {[[t("All words","सभी शब्द")], ...groups].map(([en, hindi], index) =>
        <button key={index} type="button" aria-pressed={group === index-1} onClick={()=>{choose(index-1);type("");pick("");}}>{hindi ? t(en,hindi) : en}</button>)}
    </div>
    <p role="status">{suggested ? t("Similar spelling · check before choosing","मिलती वर्तनी · चुनने से पहले जाँचें") : matches.length ? t("Words found","मिले शब्द") : t("No match. Try a shorter word or select a group.","कोई मेल नहीं। छोटा शब्द लिखें या समूह चुनें।")} {matches.length || ""}</p>
    <div className="sfWords">
      {matches.map(([,word,hindi])=><button key={word} type="button" aria-pressed={selected===word}
        onClick={()=>pick(selected===word?"":word)}>
        <span lang={hi?"hi":"en"}>{t(word,hindi)}</span>
        <span lang={hi?"en":"hi"}>{t(hindi,word)}</span>
      </button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      {current && <div className="sfMessage">
        <p lang={hi?"hi":"en"}>{t(current[4], current[5])}</p>
        <p lang={hi?"en":"hi"}>{t(current[5], current[4])}</p>
        <a href={"https://www.youtube.com/channel/UC3AcGIlqVI4nJWCwHgHFXtg/search?query="+encodeURIComponent(current[1])} target="_blank" rel="noreferrer">
          {t("Search ISLRTC for","ISLRTC पर खोजें")} “{current[1]}” <ExternalLink size={16} aria-hidden/> {t("(new tab)","(नया टैब)")}
        </a>
        <small>{t("Only the English keyword goes in the link. A video may not be available.","लिंक में केवल अंग्रेज़ी शब्द जाता है। वीडियो उपलब्ध होना ज़रूरी नहीं है।")}</small>
      </div>}
    </div>
    <a href="https://islrtc.nic.in/faq/" target="_blank" rel="noreferrer">{t("ISLRTC dictionary access guide · Q20 (new tab)","ISLRTC शब्दकोश गाइड · प्रश्न 20 (नया टैब)")}</a>
  </section>;
}

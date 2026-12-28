import { useState } from "react";
import { SignImageQuiz } from "./SignImageQuiz";
import { useLang } from "../language";

const objects = [
  ["📚", "Book", "किताब"], ["🚆", "Train", "रेलगाड़ी"], ["☂️", "Umbrella", "छाता"], ["🔑", "Key", "चाबी"], ["🍎", "Apple", "सेब"], ["🕰️", "Clock", "घड़ी"]
] as const;
function deckFor(pairs: number) {
  const deck = Array.from({length:pairs*2}, (_,i)=>i%pairs);
  for (let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}
export function MemoryMatch() {
  const {t}=useLang();
  const [pairs,setPairs]=useState(3);
  const [deck,setDeck]=useState(()=>deckFor(3));
  const [open,setOpen]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  function reset(n=pairs) {setPairs(n);setDeck(deckFor(n));setOpen([]);setMatched([]);}
  function reveal(i:number) {
    if(open.length===2||open.includes(i)||matched.includes(i))return;
    if(open.length===0){setOpen([i]);return;}
    const partner=open[0];
    if(deck[partner]===deck[i]) {setMatched(prev=>[...prev,partner,i]);setOpen([]);}
    else setOpen([partner,i]);
  }
  const status=matched.length===deck.length?t("All pairs matched!","सभी जोड़ियाँ मिल गईं!"):open.length===2?t("Different objects. Review them, then choose Continue.","अलग वस्तुएँ। उन्हें देखें, फिर आगे बढ़ें।"):t("Pairs matched","मिली जोड़ियाँ")+" "+matched.length/2+"/"+pairs;
  return <section className="exBox memory-game">
    <h2>{t("Memory match","याददाश्त की जोड़ियाँ")}</h2>
    <p>{t("A calm, predictable matching activity. No timer, sound effects or penalties. Choose the number of pairs.","शांत अभ्यास। कोई समय सीमा, आवाज़ या दंड नहीं। जोड़ियों की संख्या चुनें।")}</p>
    <div className="exRow">{[3,4,6].map(n=><button key={n} aria-pressed={pairs===n} onClick={()=>reset(n)}>{n} {t("pairs","जोड़ियाँ")}</button>)}<button onClick={()=>reset()}>{t("New round","नया दौर")}</button></div>
    <p role="status" aria-live="polite">{status}</p>
    <div className="memory-grid">{deck.map((value,i)=>{
      const shown=open.includes(i)||matched.includes(i);
      const [symbol,en,hi]=objects[value];
      return <button key={i} className={shown?"memory-card revealed":"memory-card"} aria-disabled={matched.includes(i)||open.includes(i)||open.length===2} aria-pressed={shown} aria-label={t("Card","कार्ड")+" "+(i+1)+(shown?", "+t(en,hi):", "+t("hidden","छिपा"))+(matched.includes(i)?", "+t("matched","जोड़ी मिली"):"")} onClick={()=>reveal(i)}>
        <span aria-hidden="true">{shown?symbol:"?"}</span><strong>{shown?t(en,hi):i+1}</strong>{matched.includes(i)&&<small>{t("Matched","मिल गया")}</small>}
      </button>;
    })}</div>
    {open.length===2&&<button className="primary" onClick={()=>setOpen([])}>{t("Continue","आगे बढ़ें")}</button>}
    <p>{t("Practise remembering positions and recognizing everyday objects. This is a leisure activity, not therapy or assessment.","स्थान और रोज़मर्रा की वस्तुएँ याद करने का अभ्यास। यह मनोरंजन है, चिकित्सा या मूल्यांकन नहीं।")}</p>
  </section>;
}
export function SignPractice() {
  const {t}=useLang();
  const [shown,setShown]=useState(false);
  const [answer,setAnswer]=useState<number|null>(null);
  const choices=[["I need additional help","मुझे अतिरिक्त मदद चाहिए"],["The train has arrived","रेलगाड़ी आ गई"],["I am going to school","मैं स्कूल जा रहा हूँ"]] as const;
  return <section className="exBox sign-game">
    <h2>{t("Indian Sign Language · Visual practice","भारतीय सांकेतिक भाषा · दृश्य अभ्यास")}</h2>
    <p>{t("Watch an authentic sign clip, then choose its meaning. This is a guided practice; the source video may show the answer in its title.","असली संकेत वीडियो देखें, फिर अर्थ चुनें। वीडियो का शीर्षक उत्तर बता सकता है; यह अभ्यास है।")}</p>
    {shown?<iframe className="sign-video" title="ISLRTC sign demonstration" src="https://www.youtube-nocookie.com/embed/Pgk7goTiMz0" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>:<button className="primary" onClick={()=>setShown(true)}>{t("Show sign video","संकेत वीडियो दिखाएँ")}</button>}
    <p><a href="https://www.youtube.com/watch?v=Pgk7goTiMz0" target="_blank" rel="noreferrer">{t("Open original ISLRTC clip","मूल ISLRTC वीडियो खोलें")}</a></p>
    <h3>{t("What does this sign express?","यह संकेत क्या बताता है?")}</h3>
    <div className="sign-options">{choices.map(([en,hi],i)=><button key={i} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{t(en,hi)}</button>)}</div>
    <p role="status">{answer===null?"":answer===0?t("Correct! Additional help.","सही! अतिरिक्त मदद।"):t("Try again. Watch the hand movement and expression.","फिर कोशिश करें। हाथ की गति और भाव देखें।")}</p>
    <SignImageQuiz />
    <h3>{t("Continue with official visual quizzes","आधिकारिक दृश्य क्विज़ से आगे सीखें")}</h3>
    <div className="exRow"><a href="https://www.youtube.com/watch?v=s-4jpblFYQk" target="_blank" rel="noreferrer">ISLRTC · Module 1 quiz</a><a href="https://www.youtube.com/watch?v=PN-PUV1UTAQ" target="_blank" rel="noreferrer">ISLRTC · Module 2 quiz</a></div>
    <p>{t("Source: Indian Sign Language Research and Training Centre (Government of India). This activity needs sight; text-based Communication practice is available in the games menu.","स्रोत: भारतीय सांकेतिक भाषा अनुसंधान एवं प्रशिक्षण केंद्र। दृश्य अभ्यास के लिए दृष्टि चाहिए; टेक्स्ट आधारित बातचीत अभ्यास भी उपलब्ध है।")}</p>
  </section>;
}


import { useState, useRef } from "react";
import { SignImageQuiz } from "./SignImageQuiz";
import { useLang } from "../language";

const objects = [
  ["📚", "Book", "किताब"], ["🚆", "Train", "रेलगाड़ी"], ["☂️", "Umbrella", "छाता"], ["🔑", "Key", "चाबी"], ["🍎", "Apple", "सेब"], ["🕰️", "Clock", "घड़ी"]
] as const;
function deckFor(pairs: number) {
  const deck = Array.from({length:pairs*2}, (_,i)=>i);
  for (let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}
const uses = [
  ["Read a story","कहानी पढ़ना"], ["Travel on rails","पटरी पर सफ़र करना"],
  ["Stay dry in rain","बारिश से बचना"], ["Open a lock","ताला खोलना"],
  ["Eat a fruit","फल खाना"], ["Tell the time","समय देखना"],
] as const;
const sizes = [3,4,6];
export function MemoryMatch() {
  const {t}=useLang();
  const [pairs,setPairs]=useState(3);
  const [deck,setDeck]=useState(()=>deckFor(3));
  const [open,setOpen]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [hint,setHint]=useState(false);
  const [moves,setMoves]=useState(0);
  const [lastPair,setLastPair]=useState<number[]>([]);
  const nextAction=useRef<HTMLButtonElement>(null);
  const board=useRef<HTMLDivElement>(null);
  const level=sizes.indexOf(pairs)+1;
  const done=matched.length===deck.length;
  const reviewing=open.length===2;
  const rule=level===1?t("Find two identical objects.","दो एक जैसी वस्तुएँ खोजें।"):
    level===2?t("Match each English word with its Hindi meaning. For example, Book and किताब.","हर अंग्रेज़ी शब्द का हिंदी अर्थ मिलाएँ। जैसे Book और किताब।"):
    t("Match each object to its use. A key opens a lock.","हर वस्तु को उसके काम से मिलाएँ। जैसे चाबी से ताला खोलना।");
  function focusBoard() {
    requestAnimationFrame(()=>{
      const card=board.current?.querySelector<HTMLButtonElement>('button[aria-disabled="false"]');
      (card??nextAction.current)?.focus();
    });
  }
  function reset(n=pairs) {
    setPairs(n);setDeck(deckFor(n));setOpen([]);setMatched([]);setMoves(0);setHint(false);setLastPair([]);
    focusBoard();
  }
  function label(i:number) {
    const face=deck[i], value=face%pairs;
    const [,en,hi]=objects[value];
    if(level===2)return face<pairs?en:hi;
    return level===3&&face>=pairs?t(uses[value][0],uses[value][1]):t(en,hi);
  }
  function reveal(i:number) {
    if(reviewing||open.includes(i)||matched.includes(i))return;
    setHint(false);setLastPair([]);
    if(!open.length){setOpen([i]);return;}
    const partner=open[0];
    setMoves(m=>m+1);
    if(deck[partner]%pairs===deck[i]%pairs) {
      setMatched(prev=>[...prev,partner,i]);setOpen([]);setLastPair([partner,i]);focusBoard();
    } else {setOpen([partner,i]);focusBoard();}
  }
  function spoken(i:number) {
    return <span lang={level===2?(deck[i]<pairs?"en":"hi"):undefined}>{label(i)}</span>;
  }
  const status=done?t("All pairs matched!","सभी जोड़ियाँ मिल गईं!"):
    reviewing?<>{spoken(open[0])} · {spoken(open[1])}{t(" — Different pair. Choose Continue to try again."," — अलग जोड़ी। फिर कोशिश करने के लिए आगे बढ़ें।")}</>:
    open.length?<>{spoken(open[0])}{t(" — Choose its partner."," — इसका साथी चुनें।")}</>:
    lastPair.length?<>{t("Matched! ","जोड़ी मिली! ")}{spoken(lastPair[0])} · {spoken(lastPair[1])}</>:t("Choose any card.","कोई कार्ड चुनें।");
  const target=open.length===1?deck.findIndex((v,i)=>i!==open[0]&&v%pairs===deck[open[0]]%pairs):-1;
  return <section className="exBox memory-game">
    <h2>{t("Memory match","याददाश्त की जोड़ियाँ")}</h2>
    <p>{t("Play at your pace. Pick any level, without a timer or penalties.","अपनी गति से खेलें। कोई भी स्तर चुनें। समय सीमा या दंड नहीं है।")}</p>
    <div className="exRow">{sizes.map(n=><button key={n} aria-pressed={pairs===n} onClick={()=>reset(n)}>{n} {t("pairs","जोड़ियाँ")}</button>)}<button onClick={()=>reset()}>{t("New round","नया दौर")}</button></div>
    <div className="memoryLesson">
      <strong>{t("Level","स्तर")} {level}/3 · {level===1?t("Everyday objects","रोज़ की वस्तुएँ"):level===2?t("English and Hindi","अंग्रेज़ी और हिंदी"):t("What does it do?","यह किस काम आता है?")}</strong>
      <p>{rule}</p>
      <progress aria-label={t("Pairs matched","मिली जोड़ियाँ")} max={pairs} value={matched.length/2}/>
      <p>{t("Pairs matched","मिली जोड़ियाँ")} {matched.length/2}/{pairs} · {t("Attempts","प्रयास")} {moves}</p>
    </div>
    <p role="status">{status} {hint&&target>=0&&t("Try card ","कार्ड चुनें ")+(target+1)}</p>
    <div className="memory-grid" ref={board}>{deck.map((face,i)=>{
      const found=matched.includes(i), shown=open.includes(i)||found;
      const symbol=objects[face%pairs][0];
      return <button key={i} className={"memory-card"+(shown?" revealed":"")+(found?" solved":"")} aria-disabled={found||open.includes(i)||reviewing} aria-pressed={shown} aria-label={t("Card","कार्ड")+" "+(i+1)+(shown?", "+label(i):", "+t("hidden","छिपा"))+(found?", "+t("matched","जोड़ी मिली"):"")} onClick={()=>reveal(i)}>
        <span aria-hidden="true">{shown?(level===2||level===3&&face>=pairs?found?"✓":"":symbol):"?"}</span>
        <strong lang={shown&&level===2?(face<pairs?"en":"hi"):undefined}>{shown?label(i):i+1}</strong>
        {found&&<small>{t("Matched","मिल गया")}</small>}
      </button>;
    })}</div>
    {target>=0&&<button className="secondary" onClick={()=>setHint(true)}>{t("Show a hint","संकेत देखें")}</button>}
    {reviewing&&<button ref={nextAction} className="primary" onClick={()=>{setOpen([]);focusBoard();}}>{t("Continue","आगे बढ़ें")}</button>}
    {done&&<button ref={nextAction} className="primary" onClick={()=>reset(sizes[level]??3)}>{level<3?t("Next level","अगला स्तर"):t("Play from level 1","पहले स्तर से खेलें")}</button>}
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

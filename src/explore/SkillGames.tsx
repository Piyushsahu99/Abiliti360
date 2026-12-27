import { useEffect, useRef, useState } from "react";
import { RotateCcw, CheckCircle2, ArrowRight } from "lucide-react";
import { useLang } from "../language";
type Pair = [string,string];
type Round={question:Pair;options:Pair[];correct:number;why:Pair};
const safety:Round[]=[
 {question:["A stranger asks for your verification OTP. What do you do?","कोई अजनबी आपका ओटीपी माँगता है। क्या करेंगे?"],options:[["Share it","साझा करें"],["Keep it private","निजी रखें"],["Post it online","ऑनलाइन डालें"]],correct:1,why:["One-time codes help protect your account. Never send them to another person.","ओटीपी खाते की सुरक्षा करता है। किसी को न भेजें।"]},
 {question:["A job notice asks for payment to guarantee hiring.","नौकरी दिलाने की गारंटी देकर पैसे माँगे जा रहे हैं।"],options:[["Check the original employer notice","मूल भर्ती सूचना जाँचें"],["Pay immediately","तुरंत भुगतान करें"],["Share your ID publicly","पहचान पत्र सार्वजनिक करें"]],correct:0,why:["Confirm the opportunity on an official source before paying or sharing documents.","भुगतान या दस्तावेज़ साझा करने से पहले आधिकारिक स्रोत जाँचें।"]},
 {question:["A message offers a benefit but its link looks unfamiliar.","लाभ का संदेश आया है, लेकिन लिंक अनजान है।"],options:[["Forward it","आगे भेजें"],["Enter your password","पासवर्ड भरें"],["Open the official portal yourself","आधिकारिक पोर्टल स्वयं खोलें"]],correct:2,why:["Navigate directly to the official service instead of following unexpected links.","अनजान लिंक के बजाय सीधे आधिकारिक सेवा खोलें।"]},
 {question:["Someone pressures you to share your home address in community chat.","कोई समुदाय चैट में घर का पता साझा करने का दबाव डाल रहा है।"],options:[["Share your address","पता साझा करें"],["Keep it private and report pressure","निजी रखें और रिपोर्ट करें"],["Send a photo of your ID","पहचान पत्र की तस्वीर भेजें"]],correct:1,why:["Use moderation tools and coordinate at a public meeting place when appropriate.","मॉडरेशन साधन इस्तेमाल करें और ज़रूरत पर सार्वजनिक जगह तय करें।"]},
];
const communication:Round[]=[
 {question:["You need written instructions instead of audio. Choose a clear request.","ऑडियो के बजाय लिखित निर्देश चाहिए। स्पष्ट अनुरोध चुनें।"],options:[["Please write the instructions","कृपया निर्देश लिखें"],["Go away","दूर जाएँ"],["I don't know","मुझे नहीं पता"]],correct:0,why:["A specific request explains the format you need without revealing medical details.","स्पष्ट अनुरोध से बिना चिकित्सा जानकारी बताए ज़रूरी प्रारूप समझ आता है।"]},
 {question:["Someone offers to move your wheelchair. What is a useful reply?","कोई आपकी व्हीलचेयर चलाने की पेशकश करता है। क्या कहेंगे?"],options:[["Do anything","कुछ भी करें"],["Please ask before moving it","चलाने से पहले पूछें"],["No reply is possible","जवाब संभव नहीं"]],correct:1,why:["You can decide whether and how someone helps. Consent matters.","आप तय कर सकते हैं कि मदद कैसे मिले। सहमति ज़रूरी है।"]},
 {question:["You need more time to understand an instruction.","निर्देश समझने के लिए अधिक समय चाहिए।"],options:[["Guess the meaning","अंदाज़ा लगाएँ"],["Stop learning","सीखना बंद करें"],["Please repeat one step at a time","एक बार में एक कदम दोहराएँ"]],correct:2,why:["Asking for a slower, step-by-step explanation is a valid accommodation request.","धीरे और चरणबद्ध समझाने का अनुरोध उचित है।"]},
 {question:["You are planning a campus visit and need step-free access.","कैंपस जाना है और बिना सीढ़ी का रास्ता चाहिए।"],options:[["Is there a step-free entrance?","क्या बिना सीढ़ी का प्रवेश है?"],["Is every building identical?","क्या सभी भवन एक जैसे हैं?"],["Never check the route","रास्ता न जाँचें"]],correct:0,why:["Ask about specific access features before you travel.","यात्रा से पहले ज़रूरी सुलभता सुविधाएँ पूछें।"]},
];
const sequences:Round[]=[
 {question:["Complete the sequence: 2, 4, 6, …","क्रम पूरा करें: 2, 4, 6, …"],options:[["7","7"],["8","8"],["10","10"]],correct:1,why:["Add two each time.","हर बार दो जोड़ें।"]},
 {question:["Complete the sequence: A, C, E, …","क्रम पूरा करें: A, C, E, …"],options:[["G","G"],["F","F"],["H","H"]],correct:0,why:["Skip one letter each time.","हर बार एक अक्षर छोड़ें।"]},
 {question:["Complete the sequence: 10, 8, 6, …","क्रम पूरा करें: 10, 8, 6, …"],options:[["2","2"],["5","5"],["4","4"]],correct:2,why:["Subtract two each time.","हर बार दो घटाएँ।"]},
 {question:["Complete the sequence: first, second, third, …","क्रम पूरा करें: पहला, दूसरा, तीसरा, …"],options:[["Fourth","चौथा"],["Fifth","पाँचवाँ"],["First","पहला"]],correct:0,why:["The ordinal number increases by one.","क्रम संख्या एक से बढ़ती है।"]},
];
export type SkillGame = "safety" | "communication" | "sequence";
export const skillTitles: Record<SkillGame,Pair> = {safety:["Digital safety","डिजिटल सुरक्षा"],communication:["Communication practice","बातचीत अभ्यास"],sequence:["Sequence challenge","क्रम चुनौती"]};
const games: Record<SkillGame,Round[]>={safety,communication,sequence:sequences};
export default function SkillGames({game}:{game:SkillGame}) {
 const {t}=useLang();
 const rounds=games[game];
 const [index,setIndex]=useState(0),[choice,setChoice]=useState<number|null>(null),[score,setScore]=useState(0);
 const heading=useRef<HTMLHeadingElement>(null);
 const nextButton=useRef<HTMLButtonElement>(null);
 const round=rounds[index];
 useEffect(()=>{if(index>0) heading.current?.focus();},[index]);
 useEffect(()=>{if(choice!==null) nextButton.current?.focus();},[choice]);
 function next(){setChoice(null);setIndex(i=>i+1);}
 function restart(){setScore(0);setChoice(null);setIndex(0);requestAnimationFrame(()=>heading.current?.focus());}
 return <section className="exBox skillGame">
   <h2>{t(...skillTitles[game])}</h2>
   <p>{t("No timer. Use keyboard, touch or screen reader. Results are only kept on this page.","समय सीमा नहीं है। कीबोर्ड, टच या स्क्रीन रीडर इस्तेमाल करें। परिणाम केवल इस पेज पर रहते हैं।")}</p>
   <label>{t("Rounds completed","पूरे प्रश्न")} {Math.min(index,rounds.length)}/{rounds.length}<progress max={rounds.length} value={Math.min(index,rounds.length)}/></label>
   {round ? <>
     <h3 ref={heading} tabIndex={-1}>{t(...round.question)}</h3>
     <div className="skillOptions">{round.options.map((option,i)=><button type="button" key={i} disabled={choice!==null} onClick={()=>{setChoice(i);if(i===round.correct)setScore(s=>s+1);}}>{t(...option)}</button>)}</div>
     <div role="status" className="skillFeedback">{choice!==null && <><strong>{choice===round.correct?t("Correct!","सही!"):t("Good try.","अच्छा प्रयास।")}</strong> {t(...round.why)} {choice!==round.correct && t("Answer: ","उत्तर: ")+t(...round.options[round.correct])}</>}</div>
     {choice!==null && <button type="button" ref={nextButton} className="primary" onClick={next}>{index===rounds.length-1?t("See result","परिणाम देखें"):t("Next question","अगला प्रश्न")} <ArrowRight size={18} aria-hidden="true"/></button>}
   </>:<><h3 ref={heading} tabIndex={-1}><CheckCircle2 size={24} aria-hidden="true"/> {t("Practice complete","अभ्यास पूरा")}</h3><p role="status">{t("Score","अंक")}: {score}/{rounds.length}</p><button onClick={restart}><RotateCcw size={18} aria-hidden="true"/>{t("Play again","फिर खेलें")}</button></>}
 </section>;
}

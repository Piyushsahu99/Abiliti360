import { useEffect, useRef, useState } from "react";
import { useLang } from "../language";

type Item = { letter: string; path: string };
type Question = Item & { options: string[] };
function shuffle<T>(values: T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const source = "RealSign62/RealSign-Indian-Sign-Language-Dataset";
export function SignImageQuiz() {
  const {t} = useLang();
  const [bank,setBank] = useState<Question[]>([]);
  const [state,setState] = useState<"idle"|"loading"|"available"|"unavailable">("idle");
  const [index,setIndex] = useState(0);
  const [answer,setAnswer] = useState("");
  const [score,setScore] = useState(0);
  const [imageError,setImageError] = useState(false);
  const [imageReady,setImageReady] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  async function start() {
    setState("loading");
    try {
      const response = await fetch("/isl-bank/manifest.json");
      if (!response.ok) throw new Error("Manifest unavailable");
      const data = await response.json();
      if (data.version !== 1 || data.source !== source || data.license !== "CC0-1.0" || !Array.isArray(data.images) ||
          data.images.length !== 26 || data.images.some((item: Item) => !item || !/^[A-Z]$/.test(item.letter) ||
          !["jpg","jpeg","png","webp"].some(ext => item.path === "/isl-bank/" + item.letter + "." + ext)) ||
          new Set(data.images.map((item: Item) => item.letter)).size !== 26) throw new Error("Incomplete bank");
      const shuffled = shuffle<Item>(data.images).map(item => ({...item, options: shuffle([item.letter, ...shuffle([...alphabet].filter(letter => letter !== item.letter)).slice(0, 3)])}));
      setBank(shuffled); setIndex(0); setScore(0); setAnswer(""); setImageError(false); setImageReady(false); setState("available");
    } catch { setState("unavailable"); }
  }
  const current = bank[index];
  useEffect(() => {
    const img = imageRef.current;
    if (img?.complete) {
      setImageReady(img.naturalWidth > 0);
      setImageError(img.naturalWidth === 0);
    }
  }, [current?.path, state]);
  const options = current?.options ?? [];
  const done = state === "available" && index === bank.length;
  return <section className="isl-image-quiz">
    <h3>{t("ISL alphabet photo quiz","ISL वर्णमाला फोटो क्विज़")}</h3>
    <p>{t("Identify a letter from a reviewed sign photograph. No timer. Visual activity; try Communication practice for a text-based alternative.","समीक्षित संकेत फोटो से अक्षर पहचानें। समय सीमा नहीं है। टेक्स्ट विकल्प के लिए बातचीत अभ्यास चुनें।")}</p>
    {state !== "available" && <button type="button" disabled={state==="loading"} onClick={()=>void start()}>{state==="loading"?t("Checking photo bank…","फोटो जाँच रहे हैं…"):t("Start photo quiz","फोटो क्विज़ शुरू करें")}</button>}
    {state==="unavailable" && <p role="status">{t("The complete reviewed photo bank is not available yet. Use the official video practice above.","समीक्षित फोटो संग्रह अभी उपलब्ध नहीं है। ऊपर आधिकारिक वीडियो अभ्यास करें।")}</p>}
    {state==="available" && current && !done && <>
      <p>{t("Question","प्रश्न")} {index+1} / {bank.length} · {t("Score","अंक")} {score}</p>
      <img ref={imageRef} key={current.path} src={current.path} alt={answer?t("Sign for ","का संकेत ")+current.letter:t("Hand sign photograph: identify the letter","हाथ का संकेत: अक्षर पहचानें")} onLoad={()=>setImageReady(true)} onError={()=>{setImageReady(false);setImageError(true);}} />
      {imageError ? <p role="alert">{t("Photo could not load. Restart the quiz later.","फोटो लोड नहीं हुई। बाद में दोबारा शुरू करें।")}</p> : <div className="sign-options">{options.map(letter=><button key={letter} disabled={Boolean(answer)||!imageReady} onClick={()=>{setAnswer(letter);if(letter===current.letter)setScore(s=>s+1);}}>{letter}</button>)}</div>}
      <p role="status">{answer && (answer===current.letter?t("Correct!","सही!"):t("The answer is ","उत्तर है ")+current.letter)}</p>
      {answer && <button type="button" onClick={()=>{setAnswer("");setIndex(i=>i+1);setImageError(false);setImageReady(false);}}>{t("Next photograph","अगली फोटो")}</button>}
      {imageError && <button type="button" onClick={()=>void start()}>{t("Restart quiz","क्विज़ फिर शुरू करें")}</button>}
    </>}
    {done && <><p role="status">{t("Quiz complete! Score:","क्विज़ पूरा! अंक:")} {score}/{bank.length}</p><button type="button" onClick={()=>void start()}>{t("Play again","फिर खेलें")}</button></>}
    <p><a href={"https://github.com/"+source} target="_blank" rel="noreferrer">RealSign · CC0-1.0</a></p>
  </section>;
}

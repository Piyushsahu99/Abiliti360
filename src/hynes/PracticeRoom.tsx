import { useState } from "react";
import { Link } from "react-router-dom";
import { BriefcaseBusiness, Hand, MessagesSquare } from "lucide-react";

const tracks = [
  {
    name: ["Mock interview", "इंटरव्यू अभ्यास"],
    icon: BriefcaseBusiness,
    steps: [
      [["Tell me about a problem you solved.", "आपने कोई समस्या कैसे हल की?"],
       ["At a college event, visitors missed the accessible entrance. I added directions to the invitation and asked a volunteer to test the route. Now the organisers use that route in every invite.", "कॉलेज के कार्यक्रम में लोगों को सुलभ प्रवेश द्वार नहीं मिल रहा था। मैंने निमंत्रण में रास्ता जोड़ा और एक साथी से जाँच करवाया। अब हर निमंत्रण में रास्ता दिया जाता है।"],
       ["Did you explain the problem, your action and the outcome?", "क्या आपने समस्या, अपना काम और नतीजा बताया?"]],
      [["How would you learn a new tool at work?", "काम पर कोई नया टूल कैसे सीखेंगे?"],
       ["I would try a small task, check the result with a teammate and write down the steps so I can repeat it.", "मैं पहले एक छोटा काम करूँगा, साथी से नतीजा जाँचने को कहूँगा और अगली बार के लिए तरीके लिख लूँगा।"],
       ["Did you include a way to check your work?", "क्या आपने काम जाँचने का तरीका बताया?"]],
      [["What would you like to ask the interviewer?", "आप इंटरव्यू लेने वाले से क्या पूछेंगे?"],
       ["What would a successful first month look like in this role?", "इस भूमिका में पहले महीने में मुझसे क्या उम्मीद होगी?"],
       ["Did your question help you understand the role?", "क्या आपके सवाल से काम समझने में मदद मिलेगी?"]]
    ]
  },
  {
    name: ["Clear communication", "बातचीत का अभ्यास"],
    icon: MessagesSquare,
    steps: [
      [["Ask for captions before an interview.", "इंटरव्यू से पहले कैप्शन माँगें।"],
       ["Could you enable live captions for our call on Tuesday and confirm before Monday evening?", "क्या मंगलवार की कॉल के लिए लाइव कैप्शन चालू कर सकते हैं? कृपया सोमवार शाम तक पुष्टि कर दें।"],
       ["Did you explain what you need and when? Sharing a diagnosis is optional.", "क्या आपने ज़रूरत और समय बताया? अपनी मेडिकल जानकारी देना ज़रूरी नहीं है।"]],
      [["A teammate sent a photo of a task list. Ask for text.", "साथी ने काम की सूची का फोटो भेजा। उसे टेक्स्ट में माँगें।"],
       ["Please paste the list as text here so I can read it with my screen reader.", "कृपया सूची यहाँ टेक्स्ट में भेजें ताकि मैं इसे स्क्रीन रीडर से पढ़ सकूँ।"],
       ["Is your request specific and easy to act on?", "क्या साथी को स्पष्ट है कि उसे क्या करना है?"]],
      [["Confirm a deadline you may have misunderstood.", "काम जमा करने का समय दोबारा पूछें।"],
       ["I heard Friday at 4 PM IST. Is that correct, and where should I send the file?", "मैंने शुक्रवार शाम चार बजे भारतीय समय सुना। क्या यह सही है और फ़ाइल कहाँ भेजूँ?"],
       ["Did you confirm both the time and next step?", "क्या आपने समय और अगला कदम दोनों पूछे?"]]
    ]
  },
  {
    name: ["Indian Sign Language", "भारतीय सांकेतिक भाषा"],
    icon: Hand,
    steps: [
      [["Practise a greeting with the first video.", "पहले वीडियो के साथ अभिवादन का अभ्यास करें।"],
       ["Pause after the greeting. Repeat slowly, then compare the movement and expression with the demonstration.", "अभिवादन के बाद वीडियो रोकें। धीरे दोहराएँ और वीडियो से गति और चेहरे के भाव मिलाएँ।"],
       ["Did you notice the starting hand position and facial expression?", "क्या आपने हाथ की शुरुआती स्थिति और चेहरे के भाव देखे?"]],
      [["Use the alphabet lesson to fingerspell A, B and C.", "वर्णमाला के वीडियो से A, B और C का अभ्यास करें।"],
       ["Practise each letter separately, then try the sequence without the video.", "हर अक्षर अलग सीखें। फिर बिना वीडियो देखे तीनों क्रम से करें।"],
       ["Compare hand shape and orientation with the video.", "वीडियो से हाथ के आकार और दिशा का मिलान करें।"]],
      [["Compare two signs from the family lesson.", "परिवार के वीडियो से दो संकेतों की तुलना करें।"],
       ["Watch each sign twice. Pause between them and practise one at a time.", "हर संकेत दो बार देखें। बीच में रुकें और एक बार में एक संकेत का अभ्यास करें।"],
       ["Can you tell where each movement starts and ends?", "क्या आपको हर गति की शुरुआत और अंत में अंतर समझ आया?"]]
    ]
  }
];

export function PracticeRoom({ hi }: { hi: boolean }) {
  const i = hi ? 1 : 0;
  const [track, select] = useState(0);
  const [step, move] = useState(0);
  const [hint, reveal] = useState(false);
  const current = tracks[track];
  const lesson = current.steps[step];
  const signs = track === 2;
  function go(n: number) {
    move(n);
    reveal(false);
  }
  return (
    <details className="hyRoom">
      <summary>{hi ? "अभ्यास करें · इंटरव्यू, बातचीत और सांकेतिक भाषा" : "Practice room · Interviews, communication and ISL"}</summary>
      <p>{hi ? "अपनी गति से बोलें, संकेत करें या कागज़ पर लिखें। यहाँ जवाब रिकॉर्ड या अपलोड नहीं होता।" : "Speak, sign or write on paper at your own pace. This exercise does not record or upload answers."}</p>
      <div className="hyGrid">
        {tracks.map(({ name, icon: Icon }, n) => (
          <button type="button" className="secondary" key={n} aria-pressed={track === n}
            onClick={() => { if (n !== track) { select(n); go(0); } }}>
            <Icon aria-hidden />{name[i]}
          </button>
        ))}
      </div>
      <div className="hyPractice">
        <div role="status" aria-atomic="true">
          <strong>{current.name[i]} · {Math.min(step + 1, current.steps.length)} / {current.steps.length}</strong>
          <h2>{lesson ? lesson[0][i] : hi ? "तीनों अभ्यास पूरे हुए।" : "All three exercises complete."}</h2>
          {lesson && hint && <><p>{lesson[1][i]}</p><p><strong>{hi ? "खुद जाँचें" : "Self-check"}</strong> · {lesson[2][i]}</p></>}
        </div>
        {lesson && signs && <>
          <Link to={"/academy?lesson=" + step} target="_blank" rel="noopener noreferrer">
            {hi ? "वीडियो पाठ खोलें (नया टैब)" : "Open video lesson (new tab)"}
          </Link>
          <p>{hi ? "कोई कैमरा या स्वचालित मूल्यांकन नहीं। सही संकेत की पुष्टि प्रशिक्षक से करें।" : "No camera or automated grading. Ask an ISL instructor to check your signing."}</p>
        </>}
        {lesson && <button type="button" className="secondary" aria-expanded={hint} onClick={() => reveal(!hint)}>
          {hint ? (hi ? "सुझाव छिपाएँ" : "Hide guidance") : signs ? (hi ? "अभ्यास का तरीका" : "Show practice tips") : (hi ? "उदाहरण और जाँच देखें" : "Show example and self-check")}
        </button>}
        <div className="actions">
          <button type="button" className="secondary" disabled={!step} onClick={() => go(step - 1)}>{hi ? "पिछला अभ्यास" : "Previous exercise"}</button>
          <button type="button" className="primary" onClick={() => go(lesson ? step + 1 : 0)}>
            {!lesson ? (hi ? "फिर अभ्यास करें" : "Practise again") : step === current.steps.length - 1 ? (hi ? "पूरा करें" : "Finish practice") : (hi ? "अगला अभ्यास" : "Next exercise")}
          </button>
        </div>
      </div>
    </details>
  );
}

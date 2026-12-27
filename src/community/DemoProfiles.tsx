import { useState } from "react";
import { Link } from "react-router-dom";
import { Users, MapPin, Languages, ChevronDown, UserRound } from "lucide-react";
import { useLang } from "../language";
import "./demoProfiles.css";

type Kind = "member" | "volunteer";
type Profile = {
  name: string;
  city: string;
  kind: Kind;
  role: [string,string];
  bio: [string,string];
  languages: [string,string];
  tone: string;
};

// Fictional, read-only personas. Never sent to Cognito, AppSync, or the volunteer API.
const examples: Profile[] = [
  {name:"Riya",city:"Kanpur",kind:"member",role:["Engineering student","इंजीनियरिंग छात्रा"],bio:["Planning a step-free campus visit and exploring accessible travel.","बिना सीढ़ियों वाले कैंपस मार्ग और सुलभ यात्रा की जानकारी खोज रही हैं।"],languages:["Hindi · English","हिन्दी · अंग्रेज़ी"],tone:"teal"},
  {name:"Arjun",city:"Lucknow",kind:"member",role:["College applicant","कॉलेज आवेदक"],bio:["Comparing classroom, laboratory and hostel accessibility before admission.","प्रवेश से पहले कक्षाओं, प्रयोगशालाओं और छात्रावास की सुगम्यता की तुलना कर रहे हैं।"],languages:["Hindi · English","हिन्दी · अंग्रेज़ी"],tone:"blue"},
  {name:"Zoya",city:"Kanpur",kind:"member",role:["Equipment borrower","उपकरण उधार लेने वाली सदस्य"],bio:["Exploring short-term walker loans and planning a safe pickup.","कम अवधि के वॉकर ऋण और सुरक्षित पिकअप की जानकारी देख रही हैं।"],languages:["Hindi · Urdu","हिन्दी · उर्दू"],tone:"violet"},
  {name:"Sam",city:"Delhi",kind:"member",role:["Student club organizer","छात्र क्लब आयोजक"],bio:["Learning to share accessible event schedules and readable posters.","सुलभ कार्यक्रम समय-सारणी और पढ़ने योग्य पोस्टर बनाना सीख रहे हैं।"],languages:["English · Hindi","अंग्रेज़ी · हिन्दी"],tone:"amber"},
  {name:"Neha",city:"Kanpur",kind:"volunteer",role:["Equipment guidance","उपकरण मार्गदर्शन"],bio:["Practises helping people compare equipment options and prepare pickup checklists.","उपकरण विकल्पों की तुलना और पिकअप की तैयारी वाली सूची बनाने में मदद का उदाहरण।"],languages:["Hindi · English","हिन्दी · अंग्रेज़ी"],tone:"violet"},
  {name:"Kabir",city:"Kanpur",kind:"volunteer",role:["Travel planning","यात्रा योजना"],bio:["Explores station access, step-free entrances and questions to ask before a trip.","स्टेशन की सुगम्यता, बिना सीढ़ियों वाले प्रवेश और यात्रा से पहले पूछे जाने वाले सवाल देखते हैं।"],languages:["Hindi · English","हिन्दी · अंग्रेज़ी"],tone:"blue"},
  {name:"Meera",city:"Lucknow",kind:"volunteer",role:["Education mentor","शिक्षा मार्गदर्शक"],bio:["Helps plan scholarship searches and prepare campus accessibility questions.","छात्रवृत्ति खोज और कैंपस सुगम्यता के सवाल तैयार करने में मदद का उदाहरण।"],languages:["Hindi · English","हिन्दी · अंग्रेज़ी"],tone:"teal"},
  {name:"Sara",city:"Kanpur",kind:"volunteer",role:["Digital accessibility","डिजिटल सुगम्यता"],bio:["Practises screen-reader-friendly documents, captions and simple technology guidance.","स्क्रीन रीडर के अनुकूल दस्तावेज़, कैप्शन और सरल तकनीकी मार्गदर्शन का अभ्यास।"],languages:["Hindi · English","हिन्दी · अंग्रेज़ी"],tone:"amber"},
];

export default function DemoProfiles({ initiallyOpen = false, volunteersOnly = false }: { initiallyOpen?: boolean; volunteersOnly?: boolean }) {
  const { t } = useLang();
  const [expanded, expand] = useState(initiallyOpen);
  const [kind, select] = useState<"all" | Kind>("all");
  const shown = examples.filter(p => volunteersOnly ? p.kind === "volunteer" : kind === "all" || p.kind === kind);

  return (
    <section className="demoPeople" aria-label={t("Fictional example profiles","काल्पनिक उदाहरण प्रोफ़ाइल")}>
      <button className="demoPeopleToggle" type="button" aria-expanded={expanded} onClick={() => expand(!expanded)}>
        <span className="demoPeopleIcon" aria-hidden="true"><Users size={24} /></span>
        <span className="demoPeopleHeading">
          <strong>{t("Explore sample profiles","उदाहरण प्रोफ़ाइल देखें")}</strong>
          <span>{t("Fictional members and volunteers","काल्पनिक सदस्य और स्वयंसेवक")}</span>
        </span>
        <ChevronDown size={20} aria-hidden="true" />
      </button>
      {expanded && (
        <div className="demoPeopleContent">
          <p className="demoPeopleNotice">{t("Demonstration only. These are fictional personas, not registered or verified users. They cannot be contacted, and do not count toward live community activity.","केवल प्रदर्शन। ये काल्पनिक पात्र हैं, पंजीकृत या सत्यापित उपयोगकर्ता नहीं। इनसे संपर्क नहीं किया जा सकता और इन्हें वास्तविक समुदाय गतिविधि में नहीं गिना जाता।")}</p>
          {!volunteersOnly && (
            <label className="demoPeopleFilter">
              {t("Profile type","प्रोफ़ाइल प्रकार")}
              <select value={kind} onChange={e => select(e.target.value as "all" | Kind)}>
                <option value="all">{t("All sample profiles","सभी उदाहरण")}</option>
                <option value="member">{t("Sample members","उदाहरण सदस्य")}</option>
                <option value="volunteer">{t("Sample volunteers","उदाहरण स्वयंसेवक")}</option>
              </select>
            </label>
          )}
          <div className="demoPeopleGrid">
            {shown.map(p => (
              <div className="demoPerson" key={p.name}>
                <div className="demoPersonTop">
                  <span className="demoPersonAvatar" data-tone={p.tone} aria-hidden="true">{p.name.slice(0,1)}</span>
                  <div><h3>{p.name}</h3><span className="demoPersonRole">{t(...p.role)}</span></div>
                  <span className="demoPersonBadge">{t("Demo","उदाहरण")}</span>
                </div>
                <p>{t(...p.bio)}</p>
                <div className="demoPersonMeta">
                  <span><MapPin size={16} aria-hidden="true" />{p.city}</span>
                  <span><Languages size={16} aria-hidden="true" />{t(...p.languages)}</span>
                </div>
                <span className="demoPersonType">{p.kind === "volunteer" ? t("Sample volunteer","उदाहरण स्वयंसेवक") : t("Sample member","उदाहरण सदस्य")}</span>
              </div>
            ))}
          </div>
          <Link className="secondary" to="/profile"><UserRound size={17} aria-hidden="true" />{t("Manage your own profile","अपनी प्रोफ़ाइल सँभालें")}</Link>
        </div>
      )}
    </section>
  );
}


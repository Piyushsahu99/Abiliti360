import { Link, useSearchParams } from "react-router-dom";
import { findItem } from "../modules";
import { useLang, names, desc } from "../language";
import { Academy, Games } from "./Learn";
import Library from "./Library";
import Chat from "./Chat";
import MemberChat from "../chat/MemberChat";
import { memberChatReady } from "../chat/api";
import "./explore.css";
export default function Explore({ page }: { page: string }) {
  const { t } = useLang();
  const [params] = useSearchParams();
  const [, title, Icon, summary] = findItem(page)!;
  return (
    <div className="explore">
      <div className="exHero">
        <div>
          <h1>{t(title, names[page])}</h1>
          <p>{t(summary, desc[page])}</p>
        </div>
        <Icon size={68} strokeWidth={1.3} aria-hidden />
      </div>
      <nav
        className="exTabs"
        aria-label={t("Learn and get support", "सीखें और सहायता पाएँ")}
      >
        {["chat", "academy", "guides", "games"].map((id, index) => {
          const [, , I] = findItem(id)!;
          return (
            <Link
              key={id}
              to={"/" + id}
              aria-current={id === page ? "page" : undefined}
            >
              <I aria-hidden size={18} />
              {
                [
                  t("Chat", "चैट"),
                  t("Lessons", "पाठ"),
                  t("Library", "पुस्तकालय"),
                  t("Games", "खेल"),
                ][index]
              }
            </Link>
          );
        })}
      </nav>
      {page === "chat" ? (
        <>
          {memberChatReady && <nav className="exRow" aria-label="Chat modes"><Link to="/chat" aria-current={params.get("tab")!=="members"?"page":undefined}>AI and support guide</Link><Link to="/chat?tab=members" aria-current={params.get("tab")==="members"?"page":undefined}>Member conversations</Link></nav>}
          {params.get("tab")==="members" ? <MemberChat /> : <Chat />}
        </>
      ) : page === "academy" ? (
        <Academy />
      ) : page === "games" ? (
        <Games />
      ) : (
        <Library />
      )}
    </div>
  );
}


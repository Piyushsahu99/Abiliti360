import { useIndex, IndexStatus } from "../opportunities/live";
import { memberChatReady } from "../chat/api";
import { ProfilePhoto, Trust } from "../auth/Trust";
import { useCopy } from "../copy";
import { useLang, names } from "../language";
import { Inbox, useUpdates, PrioritySummary } from "./Updates";
import Horizon from "../Horizon";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Settings,
  GraduationCap,
  BriefcaseBusiness,
  Accessibility,
  MessagesSquare,
  ArrowUpRight,
  UserRound,
  SlidersHorizontal,
} from "lucide-react";
import { directory, kinds, today, type Card } from "../hub";
import { resources } from "../resources/catalog";
import { channels, deadlineLabel } from "../opportunities/data";
import { read as readTracker } from "../opportunities/Tracker";
import { read as readEvents } from "../discovery/Discovery";
import { events } from "../discovery/catalog";
import { Save, cities, guideUrl, useAccount, windows } from "./store";
import "./account.css";
import { useMemberSession } from "./useMemberProfile";
import { fields } from "../auth/profile";

function Profile({ signedIn }: { signedIn: boolean }) {
  const copy = useCopy();

  const { data, update } = useAccount();
  return (
    <form
      className="finder"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        update(
          {
            ...(signedIn ? {} : { name: String(form.get("nickname")).trim() }),
            city: String(form.get("city")),
            topics: form.getAll("topics").map(String),
            days: Number(form.get("days")),
          },
          signedIn
            ? "Preferences saved on this device."
            : "Profile saved on this device.",
        );
      }}
    >
      <div className="choices">
        {!signedIn && (
          <label>
            {copy("Nickname (optional)")}
            <input
              name="nickname"
              maxLength={36}
              defaultValue={data.name}
              autoComplete="off"
            />
          </label>
        )}
        <label>
          {copy("Preferred location")}
          <select name="city" defaultValue={data.city}>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          {copy("Reminder window")}
          <select name="days" defaultValue={data.days}>
            {windows.map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? copy("day") : copy("days")} {copy("before")}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>{copy("What would you like to explore?")}</legend>
        <div className="topicList">
          {kinds.map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                name="topics"
                value={k}
                defaultChecked={data.topics.includes(k)}
              />
              {k}
            </label>
          ))}
        </div>
      </fieldset>
      <p>
        {copy(
          "Location prioritises matching listings. National resources can still appear. Reminders appear in the app when you open it.",
        )}
      </p>
      <button type="submit" className="primary">
        {signedIn ? copy("Save device preferences") : copy("Save profile")}
      </button>
    </form>
  );
}
function Open({ card }: { card: Card }) {
  const copy = useCopy();

  return card.url.startsWith("/") ? (
    <Link to={card.url}>
      {copy("Open")} {card.title} →
    </Link>
  ) : (
    <a href={card.url} rel="noreferrer">
      {copy("Visit")} {new URL(card.url).hostname} ↗
    </a>
  );
}
type Alert = {
  id: string;
  title: string;
  text: string;
  when: number;
  url: string;
};
export function usePlan(now: number, refreshIndex = false) {
  const index = useIndex(refreshIndex);
  const { data } = useAccount();
  const cards = (refreshIndex ? directory(now, index.channels, index.directory, index.inclusive, index.checkedInclusive) : directory(now)).filter((c) => c.source !== "Fictional event");
  const byUrl = new Map(cards.map((c) => [c.url, c]));
  for (const r of resources) {
    const url = guideUrl(r);
    byUrl.set(url, {
      title: r.title,
      category: r.category,
      provider: "Abiliti360 guide",
      details: r.benefit,
      url,
      source: "Guide",
    });
  }
  const saved = data.saved.map((mark) => ({
    ...mark,
    card: byUrl.get(mark.url),
  }));
  const tracked = readTracker().list.filter((t) =>
    ["Preparing", "Shortlisted by me"].includes(t.stage),
  );
  const bookmarked = readEvents().data.saved.map((id) => events[id]);
  const notices: Alert[] = [];
  function remind(
    url: string,
    title: string,
    when: number,
    display: string,
    kind: string,
  ) {
    const left = Date.parse(today(when)) - Date.parse(today(now));
    if (left > data.days * 86400000) return;
    const state =
      when <= now
        ? "Past"
        : left === 0
          ? "Today"
          : left === 86400000
            ? "Tomorrow"
            : "Upcoming";
    notices.push({
      url,
      title,
      when,
      text: state + " · " + display,
      id: [url, kind, when, state].join("|"),
    });
  }
  for (const c of refreshIndex ? index.channels : channels) {
    const url = c.sources[0][1];
    if (
      !saved.some((m) => m.url === url) &&
      !tracked.some((t) => t.source === c.id)
    )
      continue;
    if (c.deadline)
      remind(
        url,
        c.title,
        Date.parse(c.deadline),
        deadlineLabel(c.deadline, now),
        "deadline",
      );
    const date =
      c.provider === "Eyeway" &&
      c.area.match(/Reported closing date (\d{4}-\d{2}-\d{2})$/)?.[1];
    if (date)
      remind(
        url,
        c.title,
        Date.parse(date + "T23:59:59.999+05:30"),
        "Reported closing day " + date + " · Confirm the exact time",
        "reported",
      );
  }
  for (const m of saved)
    if (m.date)
      remind(
        m.url,
        m.title,
        Date.parse(m.date + "T23:59:59.999+05:30"),
        "Personal follow-up · " + m.date,
        "follow",
      );
  for (const e of bookmarked)
    remind(
      "/events?event=" + e.id,
      e.name,
      e.start,
      "Demo event · " + e.date + " " + e.time + " IST",
      "event",
    );
  notices.sort(
    (a, b) => Number(a.when <= now) - Number(b.when <= now) || a.when - b.when,
  );
  const unread = notices.filter((a) => !data.read.includes(a.id));
  const local = (c: Card) =>
    data.city !== "Anywhere" &&
    (c.provider + " " + c.details)
      .toLowerCase()
      .includes(data.city.toLowerCase());
  const pool = cards
    .filter(
      (c) =>
        (!data.topics.length || data.topics.includes(c.category)) &&
        !saved.some((m) => m.url === c.url),
    )
    .sort((a, b) => Number(local(b)) - Number(local(a)));
  const picks = pool.filter(
    (c, i) => pool.findIndex((p) => p.category === c.category) === i,
  );
  return {
    index,
    saved,
    bookmarked,
    notices,
    unread,
    local,
    picks: [...picks, ...pool.filter((c) => !picks.includes(c))].slice(0, 4),
  };
}
export function Account({ page, title }: { page: string; title: string }) {
  const copy = useCopy();

  const { data, message, say, failed, update, toggle } = useAccount();
  const [now, set] = useState(Date.now);
  useEffect(() => {
    say("");
    const timer = setInterval(() => set(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [page, say]);
  const { saved, bookmarked, notices, unread, picks, local, index } = usePlan(now, ["dashboard","saved","notifications"].includes(page));
  const live = useUpdates();
  const { t } = useLang();
  const isDashboard = page === "dashboard";
  const isProfile = page === "profile";
  const { member, retry } = useMemberSession(isDashboard || page === "profile");
  const signedIn = typeof member === "object";
  const profile = signedIn ? member.profile : null;
  const displayName = member === "guest" ? data.name : profile?.nickname;
  const total = saved.length + bookmarked.length;
  const filled = profile
    ? Object.keys(fields).filter((key) =>
        profile[key as keyof typeof fields].trim(),
      ).length
    : 0;
  function setDate(url: string, date: string) {
    update(
      {
        saved: data.saved.map((m) => (m.url === url ? { ...m, date } : m)),
        read: data.read.filter((k) => !k.startsWith(url + "|follow|")),
      },
      date ? "Follow-up saved." : "Follow-up removed.",
    );
  }
  const memberSummary = signedIn ? (
        <section className={isProfile ? "guide profile-summary" : "guide"}>
          <h2>
            {isProfile && <UserRound size={22} aria-hidden />}
            {isDashboard
              ? t("Profile", "प्रोफ़ाइल")
              : profile?.nickname || t("Profile", "प्रोफ़ाइल")}
          </h2>
          <p>
            {t(
              "Your private profile is not shared in community discussions.",
              "आपकी निजी प्रोफ़ाइल समुदाय में साझा नहीं होती।",
            )}
          </p>
          <label className={isProfile ? "profile-progress" : undefined}>
            {t("Profile details filled", "प्रोफ़ाइल विवरण")} · {filled}/
            {Object.keys(fields).length}
            <progress value={filled} max={Object.keys(fields).length} />
          </label>
          <p>
            {t(
              "These details are optional and do not affect identity verification.",
              "ये विवरण वैकल्पिक हैं और पहचान सत्यापन को प्रभावित नहीं करते।",
            )}
          </p>
          {profile ? (
            <>
              <p>
                {[profile.city, profile.region, profile.language]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {profile.education && (
                <p>
                  <strong>{t("Education interests", "शिक्षा में रुचि")}</strong> ·{" "}
                  {profile.education}
                </p>
              )}
              {profile.career && (
                <p>
                  <strong>{t("Career interests", "करियर में रुचि")}</strong> ·{" "}
                  {profile.career}
                </p>
              )}
            </>
          ) : (
            <p>{copy("Add a display name to personalise your dashboard.")}</p>
          )}
          <Link className={isProfile ? "profile-edit secondary" : undefined} to="/account">
            {profile
              ? t("Edit profile", "प्रोफ़ाइल बदलें")
              : t("Set up profile", "प्रोफ़ाइल बनाएँ")}
          </Link>
        </section>
      ) : null;
  return (
    <div className={"directory accountView" + (isProfile ? " profileView" : "")}>
      <div className={isDashboard ? "welcome-banner" : isProfile ? "profile-heading" : ""}>
        {member === "loading" ? (
          <span role="status">{copy("Loading profile…")}</span>
        ) : member === "unavailable" ? (
          <p role="alert">
            {copy("Could not load your profile.")}{" "}
            <button type="button" onClick={retry}>
              {t("Retry profile", "प्रोफ़ाइल फिर लोड करें")}
            </button>{" "}
            <Link to="/account">{copy("Check your account")}</Link>
          </p>
        ) : (
          <span className="badge">
            {signedIn
              ? t("Signed in", "लॉग इन")
              : t("On this device", "इस डिवाइस पर")}
          </span>
        )}
        <h1>
          {isDashboard
            ? displayName
              ? t("Welcome, ", "स्वागत है, ") + displayName + "!"
              : t("Your dashboard", "आपका डैशबोर्ड")
            : signedIn
              ? t("Your profile", "आपकी प्रोफ़ाइल")
              : title}
        </h1>
        {isProfile && (
          <div className="profile-heading-meta">
            <p>{signedIn ? t("Manage your personal details, verification and preferences.", "अपनी जानकारी, सत्यापन और पसंद सँभालें।") : t("Make Abiliti360 work the way you need.", "Abiliti360 को अपनी ज़रूरत के अनुसार चुनें।")}</p>
            {member === "guest" && <Link className="secondary" to="/account">{t("Sign in to your account", "अपने खाते में लॉग इन करें")}</Link>}
          </div>
        )}
        {isDashboard && (
          <>
            <p>
              {t(
                "Find support, share tasks or offer your time.",
                "मदद पाएँ, काम बाँटें या अपना समय दें।",
              )}
            </p>
            <div className="welcome-links">
              <Link className="primary" to="/assistance">
                {t("Request help", "मदद माँगें")} <ArrowUpRight size={18} />
              </Link>
              <Link to="/volunteers">{t("Volunteer nearby", "स्वयंसेवा करें")}</Link>
              <Link to="/caregivers">
                {t("Caregiver Support", "देखभाल में मदद")}
              </Link>
            </div>
            <Horizon />
          </>
        )}
      </div>
      {isDashboard && (
        <section
          className="dashboard-summary"
          aria-label={t("Your activity", "आपकी गतिविधि")}
        >
          <Link to="/saved">
            <strong>{total}</strong>
            <span>{t("Saved items", "सहेजे गए")}</span>
          </Link>
          <Link to="/notifications">
            <strong>{unread.length + live.count}</strong>
            <span>{t("Unread updates", "अपठित सूचनाएँ")}</span>
          </Link>
          <Link to="/profile">
            <strong>
              {signedIn ? t("Account", "खाता") : t("Device", "डिवाइस")}
            </strong>
            <span>{t("Profile & preferences", "प्रोफ़ाइल और पसंद")}</span>
          </Link>
          <Link to="/chat">
            <strong>{t("Avi", "अवि")}</strong>
            <span>{t("Support chat", "सहायता चैट")}</span>
          </Link>
        </section>
      )}
      {isDashboard && (
        <nav aria-label="Quick access" className="launchers">
          {(
            [
              ["jobs", "Jobs", BriefcaseBusiness],
              ["scholarships", "Scholarships", GraduationCap],
              ["equipment", "Equipment", Accessibility],
              ["community", "Community", MessagesSquare],
            ] as const
          ).map(([path, label, Icon]) => (
            <Link key={path} to={"/" + path}>
              <span className="tile">
                <Icon size={22} />
              </span>
              {t(label, names[path])}
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </nav>
      )}
      {!signedIn && member === "guest" && (page === "profile" || isDashboard) && (
        <section className="guide profile-login">
          <h2>{t("Make this space yours", "अपनी जगह बनाएँ")}</h2>
          <p>{t("Sign in to save your profile and photo to your account. You can keep exploring without signing in.", "प्रोफ़ाइल और फ़ोटो सहेजने के लिए लॉग इन करें। बिना लॉगिन भी सेवाएँ देखें।")}</p>
          <Link className="primary" to="/account">{t("Sign in or create account", "लॉग इन या खाता बनाएँ")}</Link>
        </section>
      )}
      {signedIn && isProfile ? (
        <div className="profile-grid">
          <ProfilePhoto key={"photo:" + member.identity} />
          {memberSummary}
          <Trust key={"trust:" + member.identity} />
        </div>
      ) : memberSummary}
      {signedIn && isProfile && memberChatReady && <Link className="secondary" to="/chat?tab=members">Manage private message permissions</Link>}
      <div className={isProfile ? "actions profile-nav" : "actions"}>
        {isDashboard && (
          <>
            <Link to="/match">
              {t("Scheme & job finder", "योजना और नौकरी खोजें")}
            </Link>
            <Link to="/impact">{t("My impact", "मेरा योगदान")}</Link>
          </>
        )}
        {!isDashboard && (
          <Link to="/dashboard">{t("Dashboard", "डैशबोर्ड")}</Link>
        )}
        {isProfile && (
          <Link to="/settings"><Accessibility size={18} aria-hidden /> {t("Accessibility settings", "सुगम्यता सेटिंग्स")}</Link>
        )}
        {page !== "profile" && (
          <Link to="/profile">
            <Settings size={17} />{" "}
            {signedIn
              ? t("Device preferences", "डिवाइस की पसंद")
              : data.name || data.topics.length
                ? t("Edit profile", "प्रोफ़ाइल बदलें")
                : t("Set preferences", "पसंद चुनें")}
          </Link>
        )}
        {page !== "saved" && (
          <Link to="/saved">
            <Bookmark size={17} /> {t("Saved", "सहेजे गए")} ({total})
          </Link>
        )}
        {page !== "notifications" && (
          <Link to="/notifications">
            <Bell size={17} /> {t("Notifications", "सूचनाएँ")} (
            {unread.length + live.count} {t("unread", "अपठित")})
          </Link>
        )}
      </div>
      {isDashboard && <PrioritySummary />}
      {failed && (
        <p role="alert">
          {copy(
            "Could not read your saved profile. Changes are paused to protect existing data.",
          )}
        </p>
      )}
      <div role="status">{message}</div>
      {page === "profile" && (signedIn || member === "guest") && (
        <section className="profile-preferences" aria-labelledby="device-preferences-title">
          {signedIn ? (
            <>
              <h2 id="device-preferences-title"><SlidersHorizontal size={22} aria-hidden /> {copy("Device preferences")}</h2>
              <p>
                {copy(
                  "These filters and reminders apply to everyone using this browser. They do not change your private profile.",
                )}
              </p>
            </>
          ) : (
            <>
              <h2 id="device-preferences-title"><SlidersHorizontal size={22} aria-hidden /> {t("Personalise this device", "इस डिवाइस की पसंद")}</h2>
              <p>{copy("Use a nickname and avoid private information. Anyone sharing this browser profile can see your choices.")}</p>
            </>
          )}
          <Profile signedIn={signedIn} />
        </section>
      )}
      {isDashboard && (
        <>
          {signedIn && (
            <p>
              {t(
                "Saved items, reminders and listing filters stay on this device.",
                "सहेजी गई सामग्री, रिमाइंडर और फ़िल्टर इस डिवाइस पर रहते हैं।",
              )}
            </p>
          )}
          <section className="guide">
            <div className="guideTop">
              <strong>{t("Coming up", "आने वाली तारीखें")}</strong>
              <span>
                {t("Next", "अगले")} {data.days} {t("days", "दिन")} · IST
              </span>
            </div>
            {notices
              .filter((n) => n.when > now)
              .slice(0, 3)
              .map((n) => (
                <p key={n.id}>
                  <b>{n.title}</b> · {n.text}
                </p>
              ))}
            {!notices.some((n) => n.when > now) && (
              <p>
                {t(
                  "No reminders in this window. Save a dated listing or add a follow-up in Saved Resources.",
                  "इस अवधि के लिए कोई रिमाइंडर नहीं है। सहेजे गए संसाधनों में तारीख जोड़ें।",
                )}
              </p>
            )}
            <Link to="/opportunities">
              {t("Browse Opportunity Hub \u2192", "सभी अवसर देखें →")}
            </Link>
          </section>
          <h2>
            {data.topics.length
              ? t("Based on your interests", "आपकी रुचि के अनुसार")
              : t("Explore opportunities", "अवसर खोजें")}
          </h2>
          <IndexStatus index={index} />
          {!index.loading && !picks.length && (
            <p>
              {copy(
                "No new matches for these interests. Try another topic in Profile.",
              )}
            </p>
          )}
          <div className="guideGrid">
            {!index.loading && picks.map((c) => (
              <article className="guide" key={c.url}>
                <div className="guideTop">
                  <strong>{c.category}</strong>
                  <span>{local(c) ? data.city + " match" : c.source}</span>
                </div>
                <h3>{c.title}</h3>
                <p>{c.provider}</p>
                <p>{c.details}</p>
                <Open card={c} />
                <Save title={c.title} url={c.url} />
              </article>
            ))}
          </div>
        </>
      )}
      {page === "saved" && (
        <>
          <p>
            {copy(
              "Dates you add are personal reminders. Check official deadlines at the source.",
            )}
          </p>
          {!total && <p>{copy("No saved resources yet.")}</p>}
          <Link to="/opportunities">{copy("Explore opportunities →")}</Link>
          <div className="guideGrid">
            {saved.map((m) => {
              const job = index.channels.find((c) => c.sources[0][1] === m.url);
              return (
                <article className="guide" key={m.url}>
                  <strong>{m.card?.category ?? copy("Archived")}</strong>
                  <h2>{m.title}</h2>
                  {job?.deadline && <p>{deadlineLabel(job.deadline, now)}</p>}
                  {m.card ? (
                    <>
                      <p>{m.card.provider}</p>
                      <Open card={m.card} />
                    </>
                  ) : (
                    <p>{copy("Expired or no longer in the directory.")}</p>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setDate(
                        m.url,
                        String(new FormData(e.currentTarget).get("date")),
                      );
                    }}
                  >
                    <label>
                      {copy("Follow-up date (IST)")}
                      <input
                        key={m.date ?? ""}
                        type="date"
                        name="date"
                        min={today(now)}
                        max="2099-12-31"
                        required
                        defaultValue={m.date}
                      />
                    </label>
                    <button className="secondary">
                      {copy("Set follow-up")}
                    </button>
                    {m.date && (
                      <button type="button" onClick={() => setDate(m.url, "")}>
                        {copy("Clear follow-up")}
                      </button>
                    )}
                  </form>
                  <button onClick={() => toggle(m.url, m.title)}>
                    {copy("Remove saved item")}
                  </button>
                </article>
              );
            })}
            {bookmarked.map((e) => (
              <article className="guide" key={e.id}>
                <strong>{copy("Fictional event")}</strong>
                <h2>{e.name}</h2>
                <p>
                  {e.date} · {e.time} IST
                </p>
                <Link to={"/events?saved&event=" + e.id}>
                  {copy("Manage event bookmark →")}
                </Link>
              </article>
            ))}
          </div>
        </>
      )}
      {page === "notifications" && (
        <>
          <Inbox />
          <h2>{copy("Device reminders")}</h2>
          <p>
            {copy(
              "In-app reminders for saved dates, demo events and applications being prepared. All times are in India. No email or push messages are sent.",
            )}
          </p>
          <div className="guideTop">
            <strong>
              {unread.length} {copy("unread")}
            </strong>
            {unread.length > 0 && (
              <button
                onClick={() =>
                  update(
                    { read: notices.map((n) => n.id) },
                    "Device reminders marked read.",
                  )
                }
              >
                {live.snapshot
                  ? copy("Mark device reminders read")
                  : copy("Mark all as read")}
              </button>
            )}
          </div>
          {!notices.length && (
            <p>
              {copy(
                "No reminders yet. Save an opportunity or adjust your reminder window.",
              )}
            </p>
          )}
          {notices.map((n) => {
            const read = data.read.includes(n.id);
            return (
              <article className="guide" key={n.id}>
                <strong>{read ? copy("Read") : copy("Unread")}</strong>
                <h2>{n.title}</h2>
                <p>{n.text}</p>
                <div className="actions">
                  <Link
                    to={
                      n.url.startsWith("/events")
                        ? n.url
                        : saved.some((m) => m.url === n.url)
                          ? "/saved"
                          : "/jobs"
                    }
                  >
                    {copy("View details →")}
                  </Link>
                  <button
                    onClick={() =>
                      update(
                        {
                          read: read
                            ? data.read.filter((id) => id !== n.id)
                            : [...data.read, n.id],
                        },
                        read ? "Marked unread." : "Marked read.",
                      )
                    }
                  >
                    {read ? copy("Mark unread") : copy("Mark read")}
                  </button>
                </div>
              </article>
            );
          })}
        </>
      )}
    </div>
  );
}




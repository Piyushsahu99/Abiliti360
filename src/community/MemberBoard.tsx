import { platformCall, connected as platformReady } from "../platform";
import { Accessibility, BadgeCheck } from "lucide-react";
import { useLang } from "../language";
import { useCopy } from "../copy";
import { useState, useEffect, useRef, useMemo, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { MessagesSquare, Plus, RefreshCw, Users, HandHeart, Compass, GraduationCap, Search } from "lucide-react";
import { useMemberSession } from "../account/useMemberProfile";
import { safe, topics } from "./model";
import { network, connected as networkReady, type GroupState } from "../network/api";
import {
  connected,
  create,
  list,
  remove,
  review,
  type Entry,
  type Kind,
  type View,
} from "./api";
import { memberChatReady } from "../chat/api";
import { Community } from "./Community";
import { supportSignIn } from "../auth/continueTo";
import DemoProfiles from "./DemoProfiles";
import type { Desk } from "./model";

const labels = {
  shared: "Discussion",
  mine: "My posts & replies",
  queue: "Review queue",
};
const names = {
  Post: "Question",
  Comment: "Reply",
  ModerationReport: "Report",
};
type Cursor = Partial<Record<Kind, string | null>>;
function Compose({
  kind,
  parent,
  room,
  done,
  cancel,
}: {
  kind: Kind;
  parent?: Entry;
  room?: string;
  done: () => void;
  cancel: () => void;
}) {
  const copy = useCopy();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: Record<string, string> = {};
    for (const [k, v] of form) data[k] = String(v).trim();
    if (kind === "Post" && room) data.region = room;
    if (!Object.values(data).every(safe))
      return setError("Complete each field without contact details or links.");
    if (parent) {
      if (kind === "Comment") data.postId = parent.id;
      else {
        data.resourceId = parent.id;
        data.body = [parent.data.title, parent.data.body]
          .filter(Boolean)
          .join(" — ")
          .slice(0, 1500);
      }
    }
    setSaving(true);
    setError("");
    try {
      await create(kind, data);
      done();
    } catch {
      setSaving(false);
      setError(
        "Could not confirm submission. Check My posts & replies before retrying.",
      );
    }
  }
  return (
    <form onSubmit={submit} className="compose thread">
      <h2>
        {kind === "Post"
          ? copy("Ask a question")
          : kind === "Comment"
            ? copy("Write a reply")
            : copy("Report content")}
      </h2>
      {parent && <p>{parent.data.title || parent.data.body}</p>}
      {kind === "Post" && room && (
        <p>
          Group: <strong>{room}</strong>
        </p>
      )}
      <p>
        {kind === "ModerationReport"
          ? copy("Only moderators can review your report.")
          : copy(
              "Moderators review submissions before other members can read them.",
            )}{" "}
        {copy("Leave out contact details, links and medical information.")}
      </p>
      {kind === "Post" && (
        <>
          <label>
            {copy("Topic")}
            <select name="topic">
              {[...topics, "Employment", "Other"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            {copy("Question")}
            <input name="title" required maxLength={150} />
          </label>
        </>
      )}
      <label>
        {kind === "ModerationReport"
          ? copy("Reason for report")
          : kind === "Comment"
            ? copy("Your reply")
            : copy("Details")}
        <textarea
          name={kind === "ModerationReport" ? "reason" : "body"}
          maxLength={kind === "ModerationReport" ? 350 : 1500}
          required
        />
      </label>
      <p role="alert">{error}</p>
      <div className="line">
        <button disabled={saving} className="primary">
          {saving
            ? copy("Sending…")
            : kind === "ModerationReport"
              ? copy("Send report")
              : copy("Submit for review")}
        </button>
        <button type="button" disabled={saving} onClick={cancel}>
          {copy("Cancel")}
        </button>
      </div>
    </form>
  );
}
function Board({ staff }: { staff: boolean }) {
  const copy = useCopy();

  const [view, setView] = useState<View>("shared");
  const [groupsOnly,setGroupsOnly] = useState(false);
  const [items, setItems] = useState<Entry[]>([]);
  const { t } = useLang();
  const [badges, setBadges] = useState<Record<string, number>>({});
  const [pwdBadges, setPwdBadges] = useState<Record<string, number>>({});
  useEffect(() => {
    setBadges({});
    setPwdBadges({});
    if (!platformReady || view !== "shared" || !items.length) return;
    let live = true;
    async function refresh() {
      const verified: Record<string, number> = {};
      const pwd: Record<string, number> = {};
      try {
        for (let i = 0; i < items.length; i += 100) {
          const entries = items
            .slice(i, i + 100)
            .map(({ id, kind }) => ({ id, kind }));
          const data = await platformCall("trustBadges", undefined, {
            entries,
          });
          Object.assign(verified, data.badges);
          Object.assign(pwd, data.pwdBadges || {});
        }
        if (live) {setBadges(verified);setPwdBadges(pwd);}
      } catch {
        if (live) {setBadges({});setPwdBadges({});}
      }
    }
    void refresh();
    const interval = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 60000);
    const resume = () => {
      if (!document.hidden) {
        setBadges({});setPwdBadges({});
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      live = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [items, view]);
  const mark = (id: string) =>
    view === "shared" && badges[id] > Date.now() / 1000 ? (
      <span className="trustMark">
        {pwdBadges[id] > Date.now()/1000 ? <><Accessibility aria-hidden size={17}/>{t("Divyangjan · credential reviewed","दिव्यांगजन · प्रमाण जाँचा गया")}</> : <><BadgeCheck aria-hidden size={17} />{t("Verified member", "सत्यापित सदस्य")}</>}
      </span>
    ) : null;
  const [cursor, setCursor] = useState<Cursor>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [sort, setSort] = useState<"latest" | "earliest" | "replies">("latest");
  const requestVersion = useRef(0);
  const [room, setRoom] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [roomType, setRoomType] = useState<"city" | "train" | "topic">("city");
  const [groupTopic, setGroupTopic] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [groupError, setGroupError] = useState("");
  const [savedGroups, setSavedGroups] = useState<string[]>([]);
  const [followBusy, setFollowBusy] = useState(false);
  const [followReady, setFollowReady] = useState(false);
  const [followError, setFollowError] = useState("");
  async function loadFollows() {
    setFollowBusy(true); setFollowError("");
    try { const result = await network<GroupState>("groups"); setSavedGroups(result.savedGroups || []); setFollowReady(true); }
    catch { setFollowError("Could not load your followed groups. Try again."); }
    finally { setFollowBusy(false); }
  }
  useEffect(() => { if (networkReady) void loadFollows(); }, []);
  async function toggleFollow(name: string) {
    setFollowBusy(true); setFollowError("");
    try {
      const following = savedGroups.some(group => group.toLowerCase() === name.toLowerCase());
      const result = await network<GroupState>(following ? "unfollowGroup" : "followGroup", {group:name});
      setSavedGroups(result.savedGroups || []);
    } catch { setFollowError("Could not confirm the change. Refresh followed groups and try again."); }
    finally { setFollowBusy(false); }
  }
  const quickGroups = ["Exam scribes", "Travel companions", "Accessibility and equipment", "Education and careers"];
  const [city, setCity] = useState("");
  const [train, setTrain] = useState("");
  const [tripDate, setTripDate] = useState("");
  function openGroup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGroupError("");
    const value =
      roomType === "city"
        ? "City: " + city.trim()
        : roomType === "topic"
          ? "Topic: " + groupTopic.trim()
          : "Train " +
          train +
          " on " +
          new Date(tripDate + "T12:00:00Z").toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          });
    if (
      !safe(value) ||
      (roomType === "city" && !/^[\p{L}\p{M} .'-]{2,45}$/u.test(city.trim())) ||
      (roomType === "topic" && !/^[\p{L}\p{M} .’'&-]{2,40}$/u.test(groupTopic.trim())) ||
      (roomType === "train" &&
        (!/^\d{5}$/.test(train) ||
          !tripDate ||
          !Number.isFinite(Date.parse(tripDate))))
    ) {
      setGroupError("Enter a valid city, topic name or five-digit train number and journey date. Do not include personal details.");
      return;
    }
    openRoom(value);
  }
  function openRoom(value: string) {
    setGroupsOnly(false);
    setGroupError("");
    setRoom(value);
    setAutoRefresh(false);
    setFilter("");
    setTopicFilter("");
    if (view !== "shared") void load("shared");
  }
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<{ kind: Kind; parent?: Entry } | null>(
    null,
  );
  const [deleting, setDeleting] = useState("");
  async function load(next: View, more = false) {
    const version = ++requestVersion.current;
    setError("");
    setLoading(true);
    setDeleting("");
    if (more || next !== "shared") setAutoRefresh(false);
    if (!more) {
      setHistoryLoaded(false);
      setView(next);
      if (next !== view) {
        setItems([]);
        setCursor({});
        setFilter("");
        setTopicFilter("");
        setSort("latest");
      }
    }
    try {
      const kinds: Kind[] =
        next === "shared"
          ? ["Post", "Comment"]
          : ["Post", "Comment", "ModerationReport"];
      const pages = await Promise.all(
        kinds
          .filter((k) => !more || cursor[k])
          .map(async (k) => ({
            kind: k,
            ...(await list(next, k, more ? cursor[k] : null)),
          })),
      );
      if (version !== requestVersion.current) return;
      if (more) setHistoryLoaded(true);
      setCursor(Object.fromEntries(pages.map((p) => [p.kind, p.nextToken])));
      setItems((prev) =>
        Array.from(
          new Map(
            [...(more ? prev : []), ...pages.flatMap((p) => p.items)].map(
              (i) => [i.id, i],
            ),
          ).values(),
        ).sort((a, b) => b.created.localeCompare(a.created)),
      );
    } catch {
      if (version !== requestVersion.current) return;
      setAutoRefresh(false);
      setError(
        "Could not update discussions. Previously loaded items remain visible. Try Refresh.",
      );
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }
  useEffect(() => {
    void load("shared");
    return () => { requestVersion.current++; };
  }, []);
  // Opt-in: only refresh approved shared pages in the foreground, and
  // never replace a member's draft, review queue or paginated history.
  useEffect(() => {
    if (!autoRefresh || !room || view !== "shared" || draft || loading) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void load("shared");
    }, 60000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, room, view, draft, loading]);
  async function act(item: Entry, approve?: boolean) {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (approve === undefined) await remove(item);
      else await review(item, approve);
      if (version !== requestVersion.current) return;
      setItems((old) => old.filter((i) => i.id !== item.id));
      setDeleting("");
      setNotice(
        approve === undefined
          ? "Removed from your activity."
          : !approve
            ? "Rejected."
            : item.kind === "ModerationReport"
              ? "Report reviewed."
              : "Published to the discussion.",
      );
    } catch {
      if (version !== requestVersion.current) return;
      setError(
        "This action could not be confirmed. Refresh to check its status.",
      );
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }
  function compose(kind: Kind, parent?: Entry) {
    setDraft({ kind, parent });
    setNotice("");
    setError("");
    window.scrollTo(0, 0);
  }
  const rows = useMemo(() => items.filter((i) => view !== "shared" || i.kind === "Post"), [items, view]);
  const repliesByPost = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of items) if (entry.kind === "Comment" && entry.data.postId) {
      const key = entry.data.postId;
      const replies = map.get(key) || [];
      replies.push(entry);
      map.set(key, replies);
    }
    return map;
  }, [items]);
  const availableTopics = [...new Set(rows.map(row => row.data.topic).filter(Boolean))].sort();
  const groups = new Map<string, { name: string; count: number }>();
  if (view === "shared") for (const row of rows) {
    const name = row.data.region;
    if (!name) continue;
    const key = name.toLowerCase();
    const old = groups.get(key);
    groups.set(key, { name: old?.name || name, count: (old?.count || 0) + 1 });
  }
  const discovered = [...groups.values()].filter(({ name }) => name.toLowerCase().includes(groupSearch.trim().toLowerCase())).sort((a,b) => b.count - a.count || a.name.localeCompare(b.name));
  const query = filter.trim().toLowerCase();
  const visibleRows = rows.filter(
    (i) =>
      (view !== "shared" ||
        !room ||
        i.data.region?.toLowerCase() === room.toLowerCase()) &&
      (!topicFilter || i.data.topic === topicFilter) &&
      (!query ||
        [i.data.title, i.data.body, i.data.topic, i.data.region].some((value) =>
          value?.toLowerCase().includes(query),
        )),
  ).sort((a,b) => sort === "earliest" ? a.created.localeCompare(b.created) : sort === "replies" && view === "shared" ? (repliesByPost.get(b.id)?.length || 0) - (repliesByPost.get(a.id)?.length || 0) || b.created.localeCompare(a.created) : b.created.localeCompare(a.created));
  const more = Object.values(cursor).some(Boolean);
  return (
    <div className="community community-workspace">
      <div className="board-head member-hero">
        <span className="badge">
          <MessagesSquare size={17} /> {copy("Members")}
        </span>
        <h1>{copy("Community")}</h1>
        {platformReady && (
          <p>
            {t(
              "A badge confirms an account check only. Always check advice independently.",
              "बैज केवल खाते की जाँच दिखाता है। सलाह की पुष्टि खुद करें।",
            )}{" "}
            <a href="/profile">{t("Manage my badge", "अपना बैज बदलें")}</a>
          </p>
        )}
        <p>
          {copy(
            "Ask about accessible travel, education, work or equipment. Your email and private profile stay hidden.",
          )}
        </p>
        {!draft && (
          <div className="line">
            <button
              className="primary"
              disabled={loading}
              onClick={() => compose("Post")}
            >
              <Plus size={18} />
              {copy("Ask a question")}
            </button>
            <Link className="secondary" to="/dashboard">
              {copy("Dashboard")}
            </Link>
            <Link className="secondary" to="/chat">
              {t("Support chat", "सहायता चैट")}
            </Link>
          </div>
        )}
      </div>
      {draft ? (
        <Compose
          {...draft}
          room={room}
          cancel={() => setDraft(null)}
          done={() => {
            setDraft(null);
            setNotice(
              "Submitted for review. It may take a moment to appear in My posts & replies.",
            );
            void load("mine");
          }}
        />
      ) : (
        <>
          <nav className="line board-tools" aria-label="Community views">
            {(Object.keys(labels) as View[])
              .filter((v) => staff || v !== "queue")
              .map((v) => (
                <button
                  className="secondary"
                  aria-pressed={view === v && !groupsOnly}
                  key={v}
                  disabled={loading}
                  onClick={() => {
                    setGroupsOnly(false);
                    setNotice("");
                    if(view!==v) void load(v);
                  }}
                >
                  {v === "mine" ? t(labels[v], "मेरी पोस्ट और जवाब") : labels[v]}
                </button>
              ))}
            <button className="secondary" aria-pressed={groupsOnly} aria-disabled={loading} onClick={(e)=>{if(loading)return; e.currentTarget.focus(); setGroupsOnly(true); if(view!=="shared"){void load("shared");}}}>{t("Groups","समूह")}</button>
            <button
              className="secondary"
              disabled={loading}
              onClick={() => {
                setNotice("");
                void load(view);
              }}
            >
              <RefreshCw size={16} />
              {copy("Refresh")}
            </button>
          </nav>
          <div className="community-layout" data-view={groupsOnly ? "groups" : view}>
          {view === "shared" && (
            <section className="thread group-discovery groupPanel">
              <h2>{t("Support groups", "सहायता समूह")}</h2>
              <p>
                {t(
                  "Open a group by topic, city or train. Start a discussion to establish a group in the shared board after moderation. Never share PNR, ticket, coach or seat details.",
                  "शहर या ट्रेन के सहायता समूह खोलें। पीएनआर, टिकट या सीट नंबर साझा न करें।",
                )}
              </p>
              <div className="community-group-cards" aria-label="Popular discussion groups">
                {quickGroups.map((name, index) => {
                  const Icon = [GraduationCap, Compass, HandHeart, Users][index];
                  const descriptions = ["Exam assistance", "Accessible journeys", "Equipment and daily access", "Learning and jobs"];
                  return <button key={name} type="button" disabled={loading} aria-pressed={room === "Topic: " + name} onClick={() => openRoom("Topic: " + name)}><Icon size={22} aria-hidden="true"/><strong>{name}</strong><span>{descriptions[index]}</span></button>;
                })}
              </div>
              <p><Link to="/assistance?topic=Exam%20scribe">Request an exam scribe</Link>{" · "}<Link to="/assistance?topic=Travel%20companion">Request a travel companion</Link>{" · "}<Link to="/volunteers">Offer help</Link></p>
              {networkReady && <section aria-label="Your followed groups">
                <h3>Your followed groups</h3>
                <p>Saved to your signed-in account, visible only to you. Groups remain public discussions; following does not grant private membership.</p>
                {followError && <p role="alert">{followError}</p>}
                {!followReady && <button disabled={followBusy} onClick={() => void loadFollows()}>Load followed groups</button>}
                {followReady && <div className="line">
                  {savedGroups.map(name => <button type="button" key={name} aria-pressed={name.toLowerCase() === room.toLowerCase()} onClick={() => openRoom(name)}>{name}</button>)}
                  {!savedGroups.length && <p>Open a group and follow it to find it here next time.</p>}
                </div>}
              </section>}
              <details open><summary>{t("Find or start a group", "समूह खोजें या शुरू करें")}</summary>
              <form onSubmit={openGroup} className="compose">
                <label>
                  Group type
                  <select
                    value={roomType}
                    onChange={(e) =>
                      setRoomType(e.target.value as "city" | "train" | "topic")
                    }
                  >
                    <option value="city">City support</option>
                    <option value="train">Train assistance</option>
                    <option value="topic">Interest or support topic</option>
                  </select>
                </label>
                {roomType === "city" ? (
                  <label>
                    City
                    <input
                      required
                      maxLength={45}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </label>
                ) : roomType === "topic" ? (
                  <label>Group name<input required maxLength={40} value={groupTopic} onChange={(e) => setGroupTopic(e.target.value)} placeholder="Campus accessibility" /></label>
                ) : (
                  <>
                    <label>
                      Train number (5 digits)
                      <input
                        required
                        inputMode="numeric"
                        pattern="[0-9]{5}"
                        maxLength={5}
                        value={train}
                        onChange={(e) => setTrain(e.target.value)}
                      />
                    </label>
                    <label>
                      Journey date
                      <input
                        required
                        type="date"
                        value={tripDate}
                        onChange={(e) => setTripDate(e.target.value)}
                      />
                    </label>
                  </>
                )}
                <button type="submit" disabled={loading}>
                  Open group
                </button>
              </form>
              {groupError && <p role="alert">{groupError}</p>}
              </details>
              {room && (
                <p>
                  <strong>{room}</strong>{" "}
                  {networkReady && followReady && <button type="button" disabled={followBusy} onClick={() => void toggleFollow(room)}>{savedGroups.some(name => name.toLowerCase() === room.toLowerCase()) ? "Unfollow group" : "Follow group"}</button>}{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setRoom("");
                      setAutoRefresh(false);
                    }}
                  >
                    All groups
                  </button>{" "}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => compose("Post")}
                  >
                    Start group discussion
                  </button>
                </p>
              )}
              {room && (
                <div className="line">
                  <label>
                    <input
                      type="checkbox"
                      checked={autoRefresh}
                      disabled={historyLoaded}
                      onChange={(e) => setAutoRefresh(e.target.checked)}
                    />
                    {t(
                      "Auto-refresh group every minute",
                      "हर मिनट समूह अपडेट करें",
                    )}
                  </label>
                  <p>
                    {t(
                      "Updates approved posts while this page is visible. Loading more history pauses automatic refresh until you select Refresh. This is not instant chat.",
                      "यह पेज खुला होने पर स्वीकृत पोस्ट अपडेट होती हैं। पुरानी पोस्ट लोड करने पर अपडेट रुकता है; फिर Refresh चुनें। यह तुरंत चैट नहीं है।",
                    )}
                  </p>
                </div>
              )}
              {groupsOnly && error && <p role="alert">{error}</p>}
              <h3>Discover active discussions</h3>
              <label>Search groups<input type="search" value={groupSearch} onChange={(e) => setGroupSearch(e.target.value)} placeholder="City, train or support topic" /></label>
              <p role="status">{discovered.length} matching groups in loaded approved posts</p>
              <div className="line">
                {discovered.map(({name, count}) => (
                  <button type="button" key={name.toLowerCase()} aria-pressed={room.toLowerCase() === name.toLowerCase()} onClick={() => openRoom(name)}>
                    {name} · {count} {count === 1 ? "post" : "posts"}
                  </button>
                ))}
              </div>
              {!discovered.length && <p>No matching groups in the loaded discussions. Try a popular topic or open your own group.</p>}
            </section>
          )}
          {!groupsOnly && <section className="community-feed" aria-label="Discussions">
          <div className="community-feed-heading">
            <div><h2>{(view === "shared" && room) || (view === "mine" ? t("My posts & replies", "मेरी पोस्ट और जवाब") : view === "queue" ? t("Review queue", "समीक्षा कतार") : t("Community discussions", "सामुदायिक चर्चाएँ"))}</h2>
            <p>{view === "shared" ? t("Approved member posts · loaded results", "स्वीकृत सदस्य पोस्ट · लोड किए गए परिणाम") : t("Private account activity", "निजी खाते की गतिविधि")}</p></div>
            {view === "shared" && room && <button type="button" onClick={() => {setRoom("");setAutoRefresh(false);setFilter("");setTopicFilter("");}}>{t("Clear group", "समूह हटाएँ")}</button>}
          </div>
          <label className="communitySearch">
            <span><Search size={17} aria-hidden="true"/> {t("Search loaded discussions", "लोड हुई चर्चाएँ खोजें")}</span>
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          <div className="community-feed-filters">
            <label>{t("Topic","विषय")}<select value={topicFilter} onChange={e => setTopicFilter(e.target.value)}><option value="">{t("All topics","सभी विषय")}</option>{availableTopics.map(topic => <option key={topic}>{topic}</option>)}</select></label>
            <label>{t("Sort by","क्रम")}<select value={sort} onChange={e => setSort(e.target.value as typeof sort)}><option value="latest">{t("Newest first","नवीनतम पहले")}</option><option value="earliest">{t("Oldest first","सबसे पुराना पहले")}</option>{view === "shared" && <option value="replies">{t("Most loaded replies","सबसे अधिक उत्तर")}</option>}</select></label>
            {(filter || topicFilter) && <button type="button" onClick={() => {setFilter("");setTopicFilter("");}}>{t("Clear filters","फ़िल्टर हटाएँ")}</button>}
          </div>
          <p role="status">
            {loading
              ? copy("Updating community…")
              : notice ||
                t(
                  `${visibleRows.length} of ${rows.length} loaded items`,
                  `${rows.length} में से ${visibleRows.length} लोड हुए परिणाम`,
                )}
          </p>
          {!loading && !visibleRows.length && rows.length > 0 && (
            <p>
              {t(
                "No matching loaded items. Clear the search, topic or group filter, or load more results.",
                "कोई मिलता-जुलता परिणाम नहीं। खोज, विषय या समूह फ़िल्टर हटाएँ या और परिणाम लोड करें।",
              )}
            </p>
          )}
          <p role="alert">{error}</p>
          {!loading && !error && !rows.length && (
            <section className="thread communityEmpty">
              <MessagesSquare size={32} aria-hidden="true" />
              <h2>
                {view === "shared"
                  ? copy("Start the conversation")
                  : view === "mine"
                    ? copy("No submissions yet")
                    : copy("All caught up")}
              </h2>
              <p>
                {view === "shared"
                  ? copy("Questions appear here after approval.")
                  : view === "mine"
                    ? copy(
                        "Your questions, replies and reports will appear here.",
                      )
                    : copy("There are no submissions waiting for review.")}
              </p>
            </section>
          )}
          {visibleRows.map((item) => (
            <article className="thread community-post communityPost" key={item.id}>
              <div className="line">
                <span className="badge">
                  {item.data.topic || names[item.kind]}
                </span>
                {item.data.region && <span>{item.data.region}</span>}
                {mark(item.id)}
                <span>{item.state}</span>
                <time dateTime={item.created}>
                  {new Date(item.created).toLocaleDateString("en-IN", {
                    dateStyle: "medium",
                  })}
                </time>
              </div>
              <h2>{item.data.title || names[item.kind]}</h2>
              {item.data.reason && (
                <p>
                  <strong>{copy("Reason")}</strong> · {item.data.reason}
                </p>
              )}
              <p>{item.data.body}</p>
              {item.kind === "ModerationReport" && (
                <p>
                  {copy("Reported item ·")} {item.data.resourceId}
                  {copy(
                    ". Check the original before taking action. Marking a report reviewed does not remove the post.",
                  )}
                </p>
              )}
              {item.kind === "Comment" && (
                <p>
                  {copy("Question ·")}{" "}
                  {items.find((row) => row.id === item.data.postId)?.data
                    .title || item.data.postId}
                </p>
              )}
              {view === "shared" && (
                <>
                  <p className="community-reply-count">{repliesByPost.get(item.id)?.length || 0} {t("loaded replies", "लोड किए गए उत्तर")}</p>
                  {(repliesByPost.get(item.id) || []).map((reply) => (
                      <div className="answer" key={reply.id}>
                        <strong>{copy("Community reply")}</strong>
                        {mark(reply.id)}
                        <p>{reply.data.body}</p>
                        {memberChatReady && <Link to={"/chat?"+new URLSearchParams({tab:"members",member:reply.id,kind:"Comment"})}>Request private chat with this member</Link>}
                        <button
                          disabled={loading}
                          onClick={() => compose("ModerationReport", reply)}
                        >
                          {copy("Report reply")}
                        </button>
                      </div>
                    ))}
                  <div className="line">
                    {memberChatReady && <Link to={"/chat?"+new URLSearchParams({tab:"members",member:item.id,kind:"Post"})}>Request private chat</Link>}
                    <button
                      disabled={loading}
                      onClick={() => compose("Comment", item)}
                    >
                      {copy("Add a reply")}
                    </button>
                    <button
                      disabled={loading}
                      onClick={() => compose("ModerationReport", item)}
                    >
                      {copy("Report question")}
                    </button>
                  </div>
                </>
              )}
              {view === "mine" &&
                (deleting === item.id ? (
                  <div className="line">
                    <button disabled={loading} onClick={() => void act(item)}>
                      {copy("Confirm removal")}
                    </button>
                    <button onClick={() => setDeleting("")}>
                      {copy("Cancel")}
                    </button>
                  </div>
                ) : (
                  <button
                    disabled={loading}
                    onClick={() => setDeleting(item.id)}
                  >
                    {copy("Remove")}
                  </button>
                ))}
              {view === "queue" && (
                <div className="line">
                  <button
                    disabled={loading}
                    onClick={() => void act(item, true)}
                  >
                    {item.kind === "ModerationReport"
                      ? copy("Mark reviewed")
                      : copy("Approve")}
                  </button>
                  <button
                    disabled={loading}
                    onClick={() => void act(item, false)}
                  >
                    {copy("Reject")}
                  </button>
                </div>
              )}
            </article>
          ))}
          {more && (
            <button
              disabled={loading}
              className="secondary"
              onClick={() => void load(view, true)}
            >
              {copy("Load more questions and replies")}
            </button>
          )}
          </section>}
          </div>
        </>
      )}
    </div>
  );
}
export default function MemberBoard({
  desk,
  title,
}: {
  desk: Desk;
  title: string;
}) {
  const copy = useCopy();

  const { member, retry } = useMemberSession(connected);
  if (member === "loading")
    return <p role="status">{copy("Opening community…")}</p>;
  if (member === "unavailable")
    return (
      <p role="alert">
        {copy("Could not load your session.")}{" "}
        <button type="button" onClick={retry}>
          {copy("Check session again")}
        </button>{" "}
        <Link to="/account">{copy("Check your account")}</Link>
      </p>
    );
  if (member === "guest")
    return (
      <>
        {connected && (
          <div className="thread community-join"><h2>Connect with your community</h2><p>Join support groups, ask questions and discover practical help.</p>
            <Link className="primary" to={supportSignIn("/community")}>
              {copy("Sign in to join the community")}
            </Link>{" "}
            {copy("You can try the sample discussion below.")}
          </div>
        )}
        <Community desk={desk} title={title} page="community" />
      </>
    );
  return (
    <>
      <Board
        key={member.identity}
        staff={member.groups.some(
          (g) => g === "Moderator" || g === "Administrator",
        )}
      />
      <DemoProfiles />
    </>
  );
}






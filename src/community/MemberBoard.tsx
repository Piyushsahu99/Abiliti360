import { platformCall, connected as platformReady } from "../platform";
import { BadgeCheck } from "lucide-react";
import { useLang } from "../language";
import { useCopy } from "../copy";
import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { MessagesSquare, Plus, RefreshCw } from "lucide-react";
import { useMemberSession } from "../account/useMemberProfile";
import { safe, topics } from "./model";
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
import { Community } from "./Community";
import type { Desk } from "./model";

const labels = {
  shared: "Discussion",
  mine: "My activity",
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
  done,
  cancel,
}: {
  kind: Kind;
  parent?: Entry;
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
        "Could not confirm submission. Check My activity before retrying.",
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
  const [items, setItems] = useState<Entry[]>([]);
  const { t } = useLang();
  const [badges, setBadges] = useState<Record<string, number>>({});
  useEffect(() => {
    setBadges({});
    if (!platformReady || view !== "shared" || !items.length) return;
    let live = true;
    async function refresh() {
      const verified: Record<string, number> = {};
      try {
        for (let i = 0; i < items.length; i += 100) {
          const entries = items
            .slice(i, i + 100)
            .map(({ id, kind }) => ({ id, kind }));
          const data = await platformCall("trustBadges", undefined, {
            entries,
          });
          Object.assign(verified, data.badges);
        }
        if (live) setBadges(verified);
      } catch {
        if (live) setBadges({});
      }
    }
    void refresh();
    const interval = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 60000);
    const resume = () => {
      if (!document.hidden) {
        setBadges({});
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
        <BadgeCheck aria-hidden size={17} />
        {t("Verified member", "सत्यापित सदस्य")}
      </span>
    ) : null;
  const [cursor, setCursor] = useState<Cursor>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<{ kind: Kind; parent?: Entry } | null>(
    null,
  );
  const [deleting, setDeleting] = useState("");
  async function load(next: View, more = false) {
    setError("");
    setLoading(true);
    setDeleting("");
    if (!more) {
      setView(next);
      if (next !== view) {
        setItems([]);
        setCursor({});
        setFilter("");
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
      setError(
        "Could not update discussions. Previously loaded items remain visible. Try Refresh.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load("shared");
  }, []);
  async function act(item: Entry, approve?: boolean) {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (approve === undefined) await remove(item);
      else await review(item, approve);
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
      setError(
        "This action could not be confirmed. Refresh to check its status.",
      );
    } finally {
      setLoading(false);
    }
  }
  function compose(kind: Kind, parent?: Entry) {
    setDraft({ kind, parent });
    setNotice("");
    setError("");
    window.scrollTo(0, 0);
  }
  const rows = items.filter((i) => view !== "shared" || i.kind === "Post");
  const query = filter.trim().toLowerCase();
  const visibleRows = rows.filter(
    (i) =>
      !query ||
      [i.data.title, i.data.body, i.data.topic].some((value) =>
        value?.toLowerCase().includes(query),
      ),
  );
  const more = Object.values(cursor).some(Boolean);
  return (
    <div className="community">
      <div className="board-head">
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
          cancel={() => setDraft(null)}
          done={() => {
            setDraft(null);
            setNotice(
              "Submitted for review. It may take a moment to appear in My activity.",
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
                  aria-pressed={view === v}
                  key={v}
                  disabled={loading}
                  onClick={() => {
                    setNotice("");
                    void load(v);
                  }}
                >
                  {labels[v]}
                </button>
              ))}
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
          <label>
            {t("Search loaded discussions", "लोड हुई चर्चाएँ खोजें")}
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          <p role="status">
            {loading
              ? copy("Updating community…")
              : notice ||
                t(
                  `${visibleRows.length} of ${rows.length} loaded items`,
                  `${rows.length} में से ${visibleRows.length} लोड हुए परिणाम`,
                )}
          </p>
          {query && !visibleRows.length && rows.length > 0 && (
            <p>
              {t(
                "No matching loaded items. Try another search.",
                "कोई मिलता-जुलता परिणाम नहीं। दूसरा शब्द खोजें।",
              )}
            </p>
          )}
          <p role="alert">{error}</p>
          {!loading && !error && !rows.length && (
            <section className="thread">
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
            <article className="thread" key={item.id}>
              <div className="line">
                <span className="badge">
                  {item.data.topic || names[item.kind]}
                </span>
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
                  {items
                    .filter(
                      (row) =>
                        row.kind === "Comment" && row.data.postId === item.id,
                    )
                    .map((reply) => (
                      <div className="answer" key={reply.id}>
                        <strong>{copy("Community reply")}</strong>
                        {mark(reply.id)}
                        <p>{reply.data.body}</p>
                        <button
                          disabled={loading}
                          onClick={() => compose("ModerationReport", reply)}
                        >
                          {copy("Report reply")}
                        </button>
                      </div>
                    ))}
                  <div className="line">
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
          <p className="thread">
            <Link className="primary" to="/account">
              {copy("Sign in to join the community")}
            </Link>{" "}
            {copy("You can try the sample discussion below.")}
          </p>
        )}
        <Community desk={desk} title={title} page="community" />
      </>
    );
  return (
    <Board
      key={member.identity}
      staff={member.groups.some(
        (g) => g === "Moderator" || g === "Administrator",
      )}
    />
  );
}

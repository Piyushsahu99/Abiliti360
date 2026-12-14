import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { MessagesSquare, Plus, RefreshCw } from "lucide-react";
import { useMemberProfile } from "../account/useMemberProfile";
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
          ? "Ask a question"
          : kind === "Comment"
            ? "Write a reply"
            : "Report content"}
      </h2>
      {parent && <p>{parent.data.title || parent.data.body}</p>}
      <p>
        {kind === "ModerationReport"
          ? "Only moderators can review your report."
          : "Moderators review submissions before other members can read them."}{" "}
        Leave out contact details, links and medical information.
      </p>
      {kind === "Post" && (
        <>
          <label>
            Topic
            <select name="topic">
              {[...topics, "Employment", "Other"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Question
            <input name="title" required maxLength={150} />
          </label>
        </>
      )}
      <label>
        {kind === "ModerationReport"
          ? "Reason for report"
          : kind === "Comment"
            ? "Your reply"
            : "Details"}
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
            ? "Sending…"
            : kind === "ModerationReport"
              ? "Send report"
              : "Submit for review"}
        </button>
        <button type="button" disabled={saving} onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
function Board({ staff }: { staff: boolean }) {
  const [view, setView] = useState<View>("shared");
  const [items, setItems] = useState<Entry[]>([]);
  const [cursor, setCursor] = useState<Cursor>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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
      setItems([]);
      setCursor({});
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
      setError("Unable to load discussions. Refresh or sign in again.");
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
  const more = Object.values(cursor).some(Boolean);
  return (
    <div className="community">
      <div className="board-head">
        <span className="badge">
          <MessagesSquare size={17} /> Members
        </span>
        <h1>Community</h1>
        <p>
          Ask about accessible travel, education, work or equipment. Your email
          and private profile stay hidden.
        </p>
        {!draft && (
          <div className="line">
            <button
              className="primary"
              disabled={loading}
              onClick={() => compose("Post")}
            >
              <Plus size={18} />
              Ask a question
            </button>
            <Link className="secondary" to="/dashboard">
              Dashboard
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
              Refresh
            </button>
          </nav>
          <p role="status">{loading ? "Updating community…" : notice}</p>
          <p role="alert">{error}</p>
          {!loading && !error && !rows.length && (
            <section className="thread">
              <h2>
                {view === "shared"
                  ? "Start the conversation"
                  : view === "mine"
                    ? "No submissions yet"
                    : "All caught up"}
              </h2>
              <p>
                {view === "shared"
                  ? "Questions appear here after approval."
                  : view === "mine"
                    ? "Your questions, replies and reports will appear here."
                    : "There are no submissions waiting for review."}
              </p>
            </section>
          )}
          {rows.map((item) => (
            <article className="thread" key={item.id}>
              <div className="line">
                <span className="badge">
                  {item.data.topic || names[item.kind]}
                </span>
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
                  <strong>Reason</strong> · {item.data.reason}
                </p>
              )}
              <p>{item.data.body}</p>
              {item.kind === "ModerationReport" && (
                <p>
                  Reported item · {item.data.resourceId}. Check the original
                  before taking action. Marking a report reviewed does not
                  remove the post.
                </p>
              )}
              {item.kind === "Comment" && (
                <p>
                  Question ·{" "}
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
                        <strong>Community reply</strong>
                        <p>{reply.data.body}</p>
                        <button
                          disabled={loading}
                          onClick={() => compose("ModerationReport", reply)}
                        >
                          Report reply
                        </button>
                      </div>
                    ))}
                  <div className="line">
                    <button
                      disabled={loading}
                      onClick={() => compose("Comment", item)}
                    >
                      Add a reply
                    </button>
                    <button
                      disabled={loading}
                      onClick={() => compose("ModerationReport", item)}
                    >
                      Report question
                    </button>
                  </div>
                </>
              )}
              {view === "mine" &&
                (deleting === item.id ? (
                  <div className="line">
                    <button disabled={loading} onClick={() => void act(item)}>
                      Confirm removal
                    </button>
                    <button onClick={() => setDeleting("")}>Cancel</button>
                  </div>
                ) : (
                  <button
                    disabled={loading}
                    onClick={() => setDeleting(item.id)}
                  >
                    Remove
                  </button>
                ))}
              {view === "queue" && (
                <div className="line">
                  <button
                    disabled={loading}
                    onClick={() => void act(item, true)}
                  >
                    {item.kind === "ModerationReport"
                      ? "Mark reviewed"
                      : "Approve"}
                  </button>
                  <button
                    disabled={loading}
                    onClick={() => void act(item, false)}
                  >
                    Reject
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
              Load more questions and replies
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
  const member = useMemberProfile(connected);
  if (member === "loading") return <p role="status">Opening community…</p>;
  if (member === "unavailable")
    return (
      <p role="alert">
        Could not load your session.{" "}
        <Link to="/account">Check your account</Link>
      </p>
    );
  if (member === "guest")
    return (
      <>
        {connected && (
          <p className="thread">
            <Link className="primary" to="/account">
              Sign in to join the community
            </Link>{" "}
            You can try the sample discussion below.
          </p>
        )}
        <Community desk={desk} title={title} page="community" />
      </>
    );
  return (
    <Board
      staff={member.groups.some(
        (g) => g === "Moderator" || g === "Administrator",
      )}
    />
  );
}

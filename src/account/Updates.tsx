import { useCopy } from "../copy";
import { PushControl } from "../platform";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { BellRing, ArrowUpRight, RefreshCw } from "lucide-react";
import type { Update } from "./feed";
import "./updates.css";

type Snapshot = {
  rows: Update[];
  seen: string;
  failed: string[];
  available: string[];
  account: string;
  time: number;
};
const prefix = "abiliti360.seen.";
function useFeed() {
  const { pathname } = useLocation();
  const [snapshot, set] = useState<Snapshot>(),
    [busy, working] = useState(false),
    [message, tell] = useState(""),
    [error, warn] = useState(""),
    [tick, reload] = useState(0);
  const writing = useRef(false);
  const active =
    pathname === "/impact" ||
    pathname === "/dashboard" ||
    pathname === "/notifications";
  const privatePage = ["/account", "/staff", "/"].includes(pathname);
  useEffect(() => {
    let disposed = false,
      running = false,
      last = 0;
    if (privatePage || !import.meta.env.VITE_COGNITO_POOL_ID) {
      set(undefined);
      warn("");
      tell("");
      working(false);
      return;
    }
    async function refresh() {
      if (running || writing.current || document.hidden || disposed) return;
      running = true;
      tell("");
      working(true);
      last = Date.now();
      try {
        const feed = await import("./feed");
        const account = await feed.session();
        if (disposed) return;
        if (!account) {
          set(undefined);
          return;
        }
        const data = await feed.collect(account);
        if (disposed || (await feed.session()) !== account) {
          if (!disposed) set(undefined);
          return;
        }
        if (disposed) return;
        let ids: string[] = [];
        try {
          const stored = JSON.parse(
            localStorage.getItem(prefix + account) || "[]",
          );
          if (Array.isArray(stored)) ids = stored;
        } catch {}
        const read = new Set(ids);
        const rows = data.rows.map((n) =>
          n.source === feed.assistance ? n : { ...n, unread: !read.has(n.id) },
        );
        set({ ...data, rows, account, time: Date.now() });
        warn("");
      } catch {
        if (!disposed) {
          set(undefined);
          warn("Could not check your account. Sign in again or retry.");
        }
      } finally {
        running = false;
        if (!disposed) working(false);
      }
    }
    function resume() {
      if (!document.hidden && Date.now() - last > 30000) void refresh();
    }
    if (active) {
      void refresh();
      const timer = setInterval(refresh, 120000);
      document.addEventListener("visibilitychange", resume);
      return () => {
        disposed = true;
        clearInterval(timer);
        document.removeEventListener("visibilitychange", resume);
      };
    }
    return () => {
      disposed = true;
    };
  }, [active, privatePage, pathname, tick]);
  async function mark(ids: string[], unread = false) {
    if (!snapshot || busy || writing.current) return;
    writing.current = true;
    working(true);
    warn("");
    tell("");
    try {
      const targets = new Set(ids);
      const feed = await import("./feed");
      if ((await feed.session()) !== snapshot.account) {
        set(undefined);
        throw Error();
      }
      const selected = snapshot.rows.filter((n) => targets.has(n.id));
      const remote = selected.some((n) => n.source === feed.assistance);
      const local = selected.filter((n) => n.source !== feed.assistance);
      if (remote) await feed.readAssistance(snapshot.seen);
      if (local.length) {
        const key = prefix + snapshot.account;
        const old = JSON.parse(localStorage.getItem(key) || "[]");
        const values = new Set<string>(Array.isArray(old) ? old : []);
        for (const n of local) {
          values.delete(n.id);
          if (!unread) values.add(n.id);
        }
        localStorage.setItem(key, JSON.stringify([...values].slice(-2000)));
      }
      set((prev) =>
        prev === snapshot
          ? {
              ...prev,
              rows: prev.rows.map((n) =>
                targets.has(n.id) ? { ...n, unread } : n,
              ),
            }
          : prev,
      );
      tell(
        remote
          ? "Updates marked as read."
          : unread
            ? "Marked unread."
            : "Marked read.",
      );
    } catch {
      warn("Could not save read status. Refresh and try again.");
    } finally {
      writing.current = false;
      working(false);
    }
  }
  return {
    snapshot,
    busy,
    error,
    message,
    mark,
    refresh: () => {
      tell("");
      reload((v) => v + 1);
    },
    count: snapshot?.rows.filter((n) => n.unread).length || 0,
  };
}
const Context = createContext<ReturnType<typeof useFeed> | null>(null);
export function UpdateProvider({ children }: { children: ReactNode }) {
  const feed = useFeed();
  return <Context.Provider value={feed}>{children}</Context.Provider>;
}
export const useUpdates = () => useContext(Context)!;
export function Inbox() {
  const copy = useCopy();

  const { snapshot, busy, message, error, refresh, mark, count } = useUpdates();
  const [filter, choose] = useState(
      useLocation().search === "?priority" ? "Priority" : "All",
    ),
    [limit, more] = useState(8);
  const rows = snapshot?.rows || [];
  const matched = rows.filter(
    (n) =>
      filter === "All" ||
      (filter === "Unread"
        ? n.unread
        : filter === "Priority"
          ? n.urgent
          : n.source === filter),
  );
  matched.sort(
    (a, b) =>
      Number(b.unread) - Number(a.unread) ||
      Number(b.urgent) - Number(a.urgent),
  );
  const assistance = rows.filter((n) => n.source === "Assistance" && n.unread);
  const rest = rows.filter((n) => n.source !== "Assistance" && n.unread);
  if (!snapshot && !error)
    return busy ? (
      <p role="status">{copy("Checking account updates…")}</p>
    ) : null;
  return (
    <section className="inbox" aria-label={copy("Account updates")}>
      <div className="inboxTop">
        <h2>
          <BellRing size={22} aria-hidden />
          {copy("Account updates")}
        </h2>
        <button className="secondary" disabled={busy} onClick={refresh}>
          <RefreshCw size={17} aria-hidden />
          {copy("Refresh updates")}
        </button>
      </div>
      {snapshot && <PushControl />}
      <p role="status">
        {busy
          ? copy("Checking updates…")
          : copy(message || "") ||
            (snapshot
              ? count +
                copy(" unread · Checked at ") +
                new Date(snapshot.time).toLocaleTimeString("en-IN", {
                  timeZone: "Asia/Kolkata",
                }) +
                " IST"
              : "")}
      </p>
      {error && <p role="alert">{error}</p>}
      {snapshot && (
        <>
          {!!snapshot.failed.length && (
            <p role="alert">
              {copy("Could not load")} {snapshot.failed.join(", ")}
              {copy(". Counts exclude those updates.")}
            </p>
          )}
          <p>
            {copy(
              "Checks every two minutes while this page or your dashboard is visible. Assistance read status syncs with your account. Other read marks stay on this device.",
            )}
          </p>
          <div className="inboxTools">
            <label>
              {copy("Show updates")}
              <select
                value={filter}
                onChange={(e) => {
                  choose(e.target.value);
                  more(8);
                }}
              >
                {[
                  "All",
                  "Unread",
                  "Priority",
                  ...new Set(rows.map((n) => n.source)),
                  ...(!["All", "Unread", "Priority"].includes(filter) &&
                  !rows.some((n) => n.source === filter)
                    ? [filter]
                    : []),
                ].map((f) => (
                  <option key={f} value={f}>
                    {copy(f)}
                  </option>
                ))}
              </select>
            </label>
            {!!assistance.length && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => mark(assistance.map((n) => n.id))}
              >
                {copy("Mark assistance updates read")}
              </button>
            )}
            {!!rest.length && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => mark(rest.map((n) => n.id))}
              >
                {copy("Mark other updates read")}
              </button>
            )}
          </div>
          {!matched.length && (
            <p>
              {filter === "All"
                ? copy("No account updates to show.")
                : copy("No updates match this filter.")}
            </p>
          )}
          {matched.slice(0, limit).map((n) => (
            <article key={n.id} className={n.unread ? "fresh" : ""}>
              <div>
                <strong>
                  {copy(n.source)} · {n.unread ? copy("Unread") : copy("Read")}
                  {n.urgent ? copy(" · Priority") : ""}
                </strong>
                <h3>{n.title}</h3>
                <p>{n.detail}</p>
              </div>
              <div className="inboxTools">
                <Link to={n.path} aria-label={n.path.startsWith("/equipment?") ? copy("Open") + " " + copy("Equipment") + " · " + n.title + " · " + n.detail : undefined}>
                  {copy("Open")}{" "}
                  {n.path.startsWith("/donate#")
                    ? "Second Life"
                    : n.path.startsWith("/equipment?") ? copy("Equipment") : n.path.slice(1)}{" "}
                  <ArrowUpRight size={16} aria-hidden />
                </Link>
                {n.source !== "Assistance" && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => mark([n.id], !n.unread)}
                  >
                    {n.unread ? copy("Mark as read") : copy("Mark as unread")}
                  </button>
                )}
              </div>
            </article>
          ))}
          {matched.length > limit && (
            <button className="secondary" onClick={() => more(limit + 8)}>
              {copy("Show more updates")}
            </button>
          )}
        </>
      )}
    </section>
  );
}

export function PrioritySummary() {
  const copy = useCopy();

  const { snapshot, error } = useUpdates();
  const pending = snapshot?.rows.filter((n) => n.urgent && n.unread) || [];
  if (!pending.length && !error && !snapshot?.failed.length) return null;
  return (
    <div className="prioritySummary">
      <BellRing size={22} aria-hidden />
      <div>
        {pending.length > 0 && (
          <>
            <strong>
              {pending.length} {copy("priority")}{" "}
              {pending.length === 1 ? copy("update") : copy("updates")}
            </strong>
            <p>
              {pending[0].title} · {pending[0].detail}
            </p>
          </>
        )}
        {(error || !!snapshot?.failed.length) && (
          <p>{copy("Some updates could not be checked.")}</p>
        )}
      </div>
      <Link to={pending.length ? "/notifications?priority" : "/notifications"}>
        {pending.length
          ? copy("Review priority updates")
          : copy("Check notifications")}{" "}
        <ArrowUpRight aria-hidden size={17} />
      </Link>
    </div>
  );
}

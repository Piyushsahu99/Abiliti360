import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import events from "./events.json";
import { when } from "./Explore";

type Session = {
  id?: string;
  role?: "admin" | "organization" | "member";
  key?: string;
  notices?: { id: number; creator: string; decision: string; event: string }[];
  shares?: { owner: string; viewer: string; event: string; expires: number }[];
  audit?: { id: number; notice: number; decision: string; at: number }[];
};
const local = location.origin === "http://127.0.0.1:4200";
const eventName = (id: string) => events.find((e) => e.id === id)?.name;
function EventOptions() {
  return (
    <label>
      Demo event
      <select name="event">
        {events.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name} · {e.city}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Accounts({ id, title }: { id: string; title: string }) {
  const [state, set] = useState<Session>({});
  const [loading, wait] = useState(local);
  const [message, say] = useState("");
  async function run(action: string, values: Record<string, unknown> = {}) {
    wait(true);
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...values }),
        signal: AbortSignal.timeout(8000),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) set({});
        say(data.error || "Request failed. Try again.");
        return;
      }
      set(data);
      say(
        action === "state"
          ? ""
          : action === "delete"
            ? "Account deleted."
            : action === "logout"
              ? "Signed out."
              : "Updated in the local sandbox.",
      );
    } catch {
      set({});
      say("Local service unavailable. Restart the sandbox and retry.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (local) void run("state");
  }, []);
  function submit(action: string) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const vals = Object.fromEntries(new FormData(form));
      void run(action, {
        ...vals,
        confirm: vals.confirm === "on",
        consent: vals.consent === "on",
      });
      form.reset();
    };
  }
  const admin = id === "admin",
    org = id === "organizations",
    care = id === "caregivers";
  const intro = care
    ? "Share one sample event with another demo member for 24 hours. You can revoke access at any time."
    : org
      ? "An organization can propose a sample event for review. Only approved notices appear on member profiles."
      : admin
        ? "Moderators review sample notices, withdraw approvals and inspect the decision log."
        : "Use a generated account to test sharing without a name, email address or medical details.";
  const allowed =
    state.role === (admin ? "admin" : org ? "organization" : "member");
  return (
    <div className="services">
      <span className="badge">Local account sandbox</span>
      <h1>{title}</h1>
      <p>{intro}</p>
      {!local ? (
        <section className="guide">
          <h2>Available on your own computer</h2>
          <p>
            This static demo keeps accounts offline. To try this workflow, run{" "}
            <code>npm run build</code> and <code>npm run sandbox</code> in the
            project and open http://127.0.0.1:4200/{id}.
          </p>
          <Link className="plain" to="/events">
            Explore sample events without signing in
          </Link>
        </section>
      ) : (
        <>
          <p role="status">{loading ? "Loading…" : message}</p>
          <fieldset disabled={loading}>
            <button className="plain" onClick={() => run("state")}>
              Refresh account
            </button>
            {!state.id ? (
              <div className="guideGrid">
                <form className="guide" onSubmit={submit("signup")}>
                  <h2>Create a test member</h2>
                  <p>
                    The local database stores a random ID, a sign-in key digest
                    and any shared event references. Browser bookmarks remain
                    separate. Delete the account from Profile.
                  </p>
                  <label>
                    <input type="checkbox" name="consent" required />I agree to
                    local storage for this demo.
                  </label>
                  <button className="primary">Create test account</button>
                </form>
                <form className="guide" onSubmit={submit("login")}>
                  <h2>Return to the sandbox</h2>
                  <label>
                    Demo sign-in key
                    <input
                      required
                      type="password"
                      name="key"
                      autoComplete="off"
                    />
                  </label>
                  <button className="primary">Sign in</button>
                </form>
              </div>
            ) : (
              <>
                <div className="actions">
                  <strong>
                    {state.role} · ID {state.id}
                  </strong>
                  <button className="secondary" onClick={() => run("logout")}>
                    Sign out
                  </button>
                </div>
                {state.key && (
                  <section className="guide">
                    <h2>Save your key now</h2>
                    <p>
                      This private sign-in key disappears after the next action.
                      Share only your member ID.
                    </p>
                    <code>{state.key}</code>
                  </section>
                )}
                <div className="actions">
                  <Link className="plain" to="/profile">
                    Profile
                  </Link>
                  <Link className="plain" to="/caregivers">
                    Caregiver support
                  </Link>
                  <Link className="plain" to="/organizations">
                    Organization portal
                  </Link>
                  <Link className="plain" to="/admin">
                    Administration
                  </Link>
                </div>
                {id === "profile" ? (
                  <>
                    <section className="guide">
                      <h2>Approved demo notices</h2>
                      {!state.notices?.some(
                        (n) => n.decision === "Approved",
                      ) && <p>No approved notices yet.</p>}
                      {state.notices
                        ?.filter((n) => n.decision === "Approved")
                        .map((n) => (
                          <p key={n.id}>{eventName(n.event)} · Sample only</p>
                        ))}
                    </section>
                    {state.role === "member" && (
                      <form className="guide" onSubmit={submit("delete")}>
                        <label>
                          <input type="checkbox" required name="confirm" />
                          Delete my account and all its shares. This cannot be
                          undone.
                        </label>
                        <button className="secondary">
                          Delete test account
                        </button>
                      </form>
                    )}
                  </>
                ) : !allowed ? (
                  <p>
                    Sign in with a{" "}
                    {admin
                      ? "moderator"
                      : org
                        ? "local organization"
                        : "member"}{" "}
                    key to access this page.
                  </p>
                ) : care ? (
                  <>
                    <form className="guide" onSubmit={submit("share")}>
                      <EventOptions />
                      <label>
                        Recipient member ID
                        <input
                          name="viewer"
                          required
                          maxLength={12}
                          pattern="[a-f0-9]{12}"
                        />
                      </label>
                      <label>
                        <input name="consent" type="checkbox" required />
                        Share this event and my member ID for 24 hours.
                      </label>
                      <button className="primary">Share event</button>
                    </form>
                    <h2>Shared reminders</h2>
                    <p>
                      Refresh to check current permissions. Revoking access
                      stops future reads, but cannot erase a copy someone
                      already saw.
                    </p>
                    {!state.shares?.length && <p>No active shares.</p>}
                    {state.shares?.map((s) => (
                      <article
                        className="guide"
                        key={s.owner + s.viewer + s.event}
                      >
                        <h3>{eventName(s.event)}</h3>
                        <p>
                          {s.owner === state.id
                            ? "Shared with " + s.viewer
                            : "From " + s.owner}{" "}
                          · Expires {when(new Date(s.expires).toISOString())}
                        </p>
                        {s.owner === state.id && (
                          <button
                            className="secondary"
                            onClick={() =>
                              run("revoke", {
                                viewer: s.viewer,
                                event: s.event,
                              })
                            }
                          >
                            Revoke access
                          </button>
                        )}
                      </article>
                    ))}
                  </>
                ) : (
                  <>
                    {org && (
                      <form className="guide" onSubmit={submit("submit")}>
                        <EventOptions />
                        <button className="primary">Submit for review</button>
                      </form>
                    )}
                    <h2>{admin ? "Review queue" : "My submissions"}</h2>
                    {!state.notices?.some(
                      (n) => admin || n.creator === state.id,
                    ) && <p>No notices yet.</p>}
                    {state.notices
                      ?.filter((n) => admin || n.creator === state.id)
                      .map((n) => (
                        <article key={n.id} className="guide">
                          <h3>
                            #{n.id} · {eventName(n.event)}
                          </h3>
                          <p>{n.decision}</p>
                          {admin && (
                            <div className="actions">
                              {(n.decision === "Pending"
                                ? ["Approved", "Rejected"]
                                : n.decision === "Approved"
                                  ? ["Withdrawn"]
                                  : []
                              ).map((d) => (
                                <button
                                  className="secondary"
                                  key={d}
                                  onClick={() =>
                                    run("review", { decision: d, notice: n.id })
                                  }
                                >
                                  {d === "Approved"
                                    ? "Approve"
                                    : d === "Rejected"
                                      ? "Reject"
                                      : "Withdraw"}
                                </button>
                              ))}
                            </div>
                          )}
                        </article>
                      ))}
                    {admin && (
                      <section className="guide">
                        <h2>Latest decisions</h2>
                        {state.audit?.map((a) => (
                          <p key={a.id}>
                            #{a.notice} · {a.decision} ·{" "}
                            {when(new Date(a.at).toISOString())}
                          </p>
                        ))}
                      </section>
                    )}
                  </>
                )}
              </>
            )}
          </fieldset>
        </>
      )}
    </div>
  );
}

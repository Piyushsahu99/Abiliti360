import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HeartHandshake,
  ArrowUpRight,
  KeyRound,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import { useMemberProfile } from "./account/useMemberProfile";
import "./discovery/local.css";
import "./discovery/discovery.css";
import "./care.css";

type Board = {
  id: string;
  label: string;
  version: number;
  owner: boolean;
  expires: number;
  state: "Invite" | "Confirm" | "Active";
  tasks: { key: string; title: string; due: string; done: boolean }[];
};
type Result = { today: string; boards: Board[]; code?: string };
const endpoint =
  import.meta.env.VITE_CARE_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://hy8a4v25qg.execute-api.us-east-1.amazonaws.com/caregivers"
    : "");
const configured =
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/caregivers$/.test(
    endpoint,
  );
class Problem extends Error {}
async function request(action: string, fields: object): Promise<Result> {
  const { fetchAuthSession } = await import("aws-amplify/auth");
  const token = (await fetchAuthSession()).tokens?.accessToken;
  if (!token || !configured) throw new Problem("Sign in again to continue.");
  const r = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token.toString(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...fields, action }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(16000),
  });
  const data = await r.json();
  if (!r.ok) throw new Problem(data.error || "Refresh or sign in again.");
  return data;
}
const day = (n: number) =>
  new Date(n * 1000 + 19800000).toISOString().slice(0, 10);
export default function Caregivers() {
  const member = useMemberProfile(configured);
  const [result, set] = useState<Result>(),
    [busy, working] = useState(false),
    [notice, tell] = useState(""),
    [error, warn] = useState(""),
    [secret, show] = useState(""),
    [ending, ask] = useState("");
  async function act(action = "list", fields: object = {}) {
    working(true);
    warn("");
    tell("");
    try {
      if (action !== "list") {
        const response = await request(action, fields);
        show(response.code || "");
        ask("");
      }
      const next = await request("list", {});
      set(next);
      show((old) =>
        next.boards.some((b) =>
          old.length === 24
            ? b.owner && b.state === "Invite"
            : !b.owner && b.state === "Confirm",
        )
          ? old
          : "",
      );
      tell(
        action === "list"
          ? "Up to date."
          : action === "end"
            ? "Sharing stopped and board cleared."
            : "Changes saved.",
      );
    } catch (e) {
      set(undefined);
      warn(
        e instanceof Problem
          ? e.message
          : "Could not check the board. Refresh before trying again.",
      );
    } finally {
      working(false);
    }
  }
  useEffect(() => {
    if (typeof member === "object") void act();
  }, [member]);
  const mine = result?.boards.some((b) => b.owner);
  function enter(
    label: string,
    button: string,
    action: string,
    fields: object,
  ) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void act(action, {
            ...fields,
            code: String(new FormData(e.currentTarget).get("code"))
              .trim()
              .toLowerCase(),
          });
        }}
      >
        <label>
          {label}
          <input
            name="code"
            required
            autoComplete="off"
            spellCheck={false}
            maxLength={32}
          />
        </label>
        <button className="primary" disabled={busy}>
          {button}
        </button>
      </form>
    );
  }
  return (
    <div className="local discover care">
      <section className="localHero">
        <div>
          <Link to="/dashboard">
            Dashboard <ArrowUpRight size={17} />
          </Link>
          <h1>Caregiver Support</h1>
          <p>
            Plan everyday tasks with someone you trust. Your account and private
            profile stay separate.
          </p>
        </div>
        <div className="localGraphic" aria-hidden>
          <HeartHandshake />
        </div>
      </section>
      {typeof member !== "object" ? (
        <section className="localBox">
          <h2>One checklist, two people</h2>
          <p>
            Invite a caregiver or join a family member. Either person can stop
            sharing.
          </p>
          {!configured ? (
            <p>Sharing is unavailable in this build.</p>
          ) : member === "loading" ? (
            <p role="status">Checking account…</p>
          ) : (
            <Link className="primary" to="/account">
              Sign in
            </Link>
          )}
        </section>
      ) : (
        <>
          <div className="careRow">
            <button disabled={busy} className="secondary" onClick={() => act()}>
              Refresh
            </button>
            <span role="status">{busy ? "Updating…" : notice}</span>
          </div>
          {error && <p role="alert">{error}</p>}
          {secret && (
            <section className="localBox">
              <h2>{secret.length === 24 ? "Invite code" : "Return code"}</h2>
              <p>
                Send privately to the other person. This code disappears when
                you leave.
              </p>
              <code>{secret}</code>
              <button
                className="secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(secret);
                    tell("Code copied.");
                  } catch {
                    warn("Select the code and copy it manually.");
                  }
                }}
              >
                Copy code
              </button>
            </section>
          )}
          {result?.boards.map((b) => {
            const { id, version, label } = b,
              ref = { id, version, label },
              count = b.tasks.filter((t) => t.done).length;
            return (
              <section key={label} className="localBox">
                <h2>
                  {b.owner ? "My board" : "Helping with"} · {label}
                </h2>
                <p>
                  {b.state === "Active"
                    ? "Sharing ends"
                    : "Complete pairing by"}{" "}
                  {new Date(b.expires * 1000).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </p>
                {b.state === "Invite" ? (
                  <p>
                    Waiting for the caregiver to join. Refresh once they have
                    your return code.
                  </p>
                ) : b.state === "Confirm" ? (
                  b.owner ? (
                    <>
                      <p>
                        Check who sent the return code before sharing for 90
                        days. If unsure, cancel pairing.
                      </p>
                      {enter("Return code", "Start sharing", "confirm", ref)}
                    </>
                  ) : (
                    <p>
                      Waiting for the owner to confirm. Refresh after
                      confirmation.
                    </p>
                  )
                ) : (
                  <>
                    <div className="careRow">
                      <ListChecks aria-hidden />
                      <strong>
                        {count} of {b.tasks.length} complete
                      </strong>
                    </div>
                    {b.tasks.map((t) => (
                      <div className="careRow task" key={t.key}>
                        <label>
                          <input
                            type="checkbox"
                            disabled={busy}
                            checked={t.done}
                            onChange={() =>
                              act("toggle", { ...ref, task: t.key })
                            }
                          />
                          {t.done ? <s>{t.title}</s> : t.title}
                        </label>
                        <span>
                          {!t.done && t.due < result.today
                            ? "Overdue · "
                            : t.due === result.today
                              ? "Today · "
                              : ""}
                          {t.due}
                        </span>
                        {b.owner && (
                          <button
                            disabled={busy}
                            className="secondary"
                            onClick={() =>
                              act("remove", { ...ref, task: t.key })
                            }
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                    {b.owner ? (
                      <form
                        className="careRow"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void act("add", {
                            ...ref,
                            ...Object.fromEntries(
                              new FormData(e.currentTarget),
                            ),
                          });
                        }}
                      >
                        <label>
                          Task
                          <select name="title">
                            {[
                              "Check in",
                              "Plan transport",
                              "Review forms",
                              "Collect supplies",
                              "Prepare for a visit",
                            ].map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Due date (IST)
                          <input
                            type="date"
                            required
                            name="due"
                            min={result.today}
                            max={day(b.expires)}
                            defaultValue={result.today}
                          />
                        </label>
                        <button className="primary" disabled={busy}>
                          Add task
                        </button>
                      </form>
                    ) : (
                      <p>
                        Tick tasks as you finish them. Only the owner can add or
                        remove tasks.
                      </p>
                    )}
                  </>
                )}
                {ending === id ? (
                  <div className="careRow">
                    <p>This clears the board for both people.</p>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => act("end", ref)}
                    >
                      Confirm and clear
                    </button>
                    <button className="secondary" onClick={() => ask("")}>
                      Keep board
                    </button>
                  </div>
                ) : (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => ask(id)}
                  >
                    {b.state === "Active" ? "Stop sharing" : "Cancel pairing"}
                  </button>
                )}
              </section>
            );
          })}
          {result && !secret && (
            <div className="careGrid">
              {!mine && (
                <section className="localBox">
                  <HeartHandshake aria-hidden />
                  <h2>Invite a caregiver</h2>
                  <p>
                    Send a one-time code privately. Enter their return code
                    within 30 minutes to start sharing.
                  </p>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => act("invite")}
                  >
                    Create invite
                  </button>
                </section>
              )}
              <section className="localBox">
                <KeyRound aria-hidden />
                <h2>Join as caregiver</h2>
                <p>
                  Use the code from someone you know, then send them your return
                  code.
                </p>
                {enter("Invite code", "Join board", "join", {})}
              </section>
            </div>
          )}
        </>
      )}
      <section className="localBox">
        <ShieldCheck aria-hidden />
        <h2>What you share</h2>
        <p>
          Only task names, dates and completion status. Refresh to see changes.
          Either person can end sharing. Lost a code? Cancel pairing and start
          again.
        </p>
        <p>No automatic alerts or emergency monitoring.</p>
      </section>
    </div>
  );
}

import { useCopy } from "./copy";
import { CalendarTask } from "./CalendarTask";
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

import { configured, Problem, request } from "./careApi";
type Result = Awaited<ReturnType<typeof request>>;
const day = (n: number) =>
  new Date(n * 1000 + 19800000).toISOString().slice(0, 10);
export default function Caregivers() {
  const copy = useCopy();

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
            {copy("Dashboard")} <ArrowUpRight size={17} />
          </Link>
          <h1>{copy("Caregiver Support")}</h1>
          <p>
            {copy(
              "Plan everyday tasks with someone you trust. Your account and private profile stay separate.",
            )}
          </p>
        </div>
        <div className="localGraphic" aria-hidden>
          <HeartHandshake />
        </div>
      </section>
      {typeof member !== "object" ? (
        <section className="localBox">
          <h2>{copy("One checklist, two people")}</h2>
          <p>
            {copy(
              "Invite a caregiver or join a family member. Either person can stop sharing.",
            )}
          </p>
          {!configured ? (
            <p>{copy("Sharing is unavailable in this build.")}</p>
          ) : member === "loading" ? (
            <p role="status">{copy("Checking account…")}</p>
          ) : (
            <Link className="primary" to="/account">
              {copy("Sign in")}
            </Link>
          )}
        </section>
      ) : (
        <>
          <div className="careRow">
            <button disabled={busy} className="secondary" onClick={() => act()}>
              {copy("Refresh")}
            </button>
            <span role="status">{busy ? copy("Updating…") : notice}</span>
          </div>
          {error && <p role="alert">{error}</p>}
          {secret && (
            <section className="localBox">
              <h2>
                {secret.length === 24
                  ? copy("Invite code")
                  : copy("Return code")}
              </h2>
              <p>
                {copy(
                  "Send privately to the other person. This code disappears when you leave.",
                )}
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
                {copy("Copy code")}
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
                  {b.owner ? copy("My board") : copy("Helping with")} · {label}
                </h2>
                <p>
                  {b.state === "Active"
                    ? copy("Sharing ends")
                    : copy("Complete pairing by")}{" "}
                  {new Date(b.expires * 1000).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </p>
                {b.state === "Invite" ? (
                  <p>
                    {copy(
                      "Waiting for the caregiver to join. Refresh once they have your return code.",
                    )}
                  </p>
                ) : b.state === "Confirm" ? (
                  b.owner ? (
                    <>
                      <p>
                        {copy(
                          "Check who sent the return code before sharing for 90 days. If unsure, cancel pairing.",
                        )}
                      </p>
                      {enter("Return code", "Start sharing", "confirm", ref)}
                    </>
                  ) : (
                    <p>
                      {copy(
                        "Waiting for the owner to confirm. Refresh after confirmation.",
                      )}
                    </p>
                  )
                ) : (
                  <>
                    <div className="careRow">
                      <ListChecks aria-hidden />
                      <strong>
                        {count} {copy("of")} {b.tasks.length} {copy("complete")}
                      </strong>
                    </div>
                    {b.tasks.some((t) => !t.done && t.due >= result.today) && (
                      <p>
                        {copy(
                          "Import the .ics file into your calendar. It requests a 9 am local alert. Check calendar settings. This copy stays after changes or disconnection.",
                        )}
                      </p>
                    )}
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
                            ? copy("Overdue · ")
                            : t.due === result.today
                              ? copy("Today · ")
                              : ""}
                          {t.due}
                        </span>
                        {!t.done && t.due >= result.today && (
                          <CalendarTask task={t} />
                        )}
                        {b.owner && (
                          <button
                            disabled={busy}
                            className="secondary"
                            onClick={() =>
                              act("remove", { ...ref, task: t.key })
                            }
                          >
                            {copy("Remove")}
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
                          {copy("Task")}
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
                          {copy("Due date (IST)")}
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
                          {copy("Add task")}
                        </button>
                      </form>
                    ) : (
                      <p>
                        {copy(
                          "Tick tasks as you finish them. Only the owner can add or remove tasks.",
                        )}
                      </p>
                    )}
                  </>
                )}
                {ending === id ? (
                  <div className="careRow">
                    <p>{copy("This clears the board for both people.")}</p>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => act("end", ref)}
                    >
                      {copy("Confirm and clear")}
                    </button>
                    <button className="secondary" onClick={() => ask("")}>
                      {copy("Keep board")}
                    </button>
                  </div>
                ) : (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() => ask(id)}
                  >
                    {b.state === "Active"
                      ? copy("Stop sharing")
                      : copy("Cancel pairing")}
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
                  <h2>{copy("Invite a caregiver")}</h2>
                  <p>
                    {copy(
                      "Send a one-time code privately. Enter their return code within 30 minutes to start sharing.",
                    )}
                  </p>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => act("invite")}
                  >
                    {copy("Create invite")}
                  </button>
                </section>
              )}
              <section className="localBox">
                <KeyRound aria-hidden />
                <h2>{copy("Join as caregiver")}</h2>
                <p>
                  {copy(
                    "Use the code from someone you know, then send them your return code.",
                  )}
                </p>
                {enter("Invite code", "Join board", "join", {})}
              </section>
            </div>
          )}
        </>
      )}
      <section className="localBox">
        <ShieldCheck aria-hidden />
        <h2>{copy("What you share")}</h2>
        <p>
          {copy(
            "Only task names, dates and completion status. Refresh to see changes. Either person can end sharing. Lost a code? Cancel pairing and start again.",
          )}
        </p>
        <p>{copy("No automatic alerts or emergency monitoring.")}</p>
      </section>
    </div>
  );
}

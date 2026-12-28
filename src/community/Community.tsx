import { useCopy } from "../copy";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  HandHeart,
  MessagesSquare,
  Plus,
  Users,
  Shield,
  ThumbsUp,
  MapPin,
} from "lucide-react";
import { Dialog } from "../Dialog";
import { Choice, Compose, Register } from "./Forms";
import {
  cities,
  people,
  topics,
  seed,
  safe,
  type Desk,
  type Post,
} from "./model";
import "./community.css";
import DemoProfiles from "./DemoProfiles";

function Thread({
  post: p,
  desk,
  register,
}: {
  post: Post;
  desk: Desk;
  register: () => void;
}) {
  const copy = useCopy();

  const { board: b, patch, save } = desk;
  const [reply, type] = useState(""),
    [invalid, warn] = useState(false),
    [report, flag] = useState(false);
  const own = p.author === "You";
  const matches = people.filter(
    (v) =>
      v.city === p.city && v.topic === p.topic && !b.blocked.includes(v.name),
  );
  return (
    <article className="thread communityPost">
      <div className="line">
        <span className="person">
          <b aria-hidden="true">{p.author[0]}</b>
          {p.author}
        </span>
        <span className={"tag " + (p.help ? "help" : "")}>
          {p.closed
            ? copy("Resolved")
            : p.help
              ? copy("Help request")
              : copy("Question")}
        </span>
        <span>{p.topic}</span>
        <span className="place">
          <MapPin size={15} />
          {p.city || copy("General")}
        </span>
      </div>
      <h2>{p.title}</h2>
      <p>{p.body}</p>
      {p.help && !p.closed && (
        <div className="support">
          {p.offer ? (
            <>
              <p>
                {own
                  ? "Demo invitation to " + p.offer
                  : copy("You offered help in this demo.")}
              </p>
              <button
                onClick={() =>
                  patch(p, { offer: undefined }, "Demo action withdrawn.")
                }
              >
                {copy("Withdraw")} {own ? copy("invitation") : copy("offer")}
              </button>
            </>
          ) : own ? (
            !p.city ? (
              <p>{copy("City hidden. Local matching is off.")}</p>
            ) : matches.length ? (
              matches.map((v) => (
                <div className="line" key={v.name}>
                  <span>
                    {v.name} · {v.when} {copy("· Same city and topic")}
                  </span>
                  <button
                    onClick={() =>
                      patch(
                        p,
                        { offer: v.name },
                        "Simulated only. No message sent.",
                      )
                    }
                  >
                    {copy("Simulate invite")}
                  </button>
                </div>
              ))
            ) : (
              <p>{copy("No volunteers match this city and topic yet.")}</p>
            )
          ) : (
            <button
              onClick={() =>
                b.profile
                  ? patch(
                      p,
                      { offer: "You" },
                      "Demo offer recorded. No message sent.",
                    )
                  : register()
              }
            >
              <HandHeart size={18} />
              {b.profile ? copy("Offer help") : copy("Register to offer help")}
            </button>
          )}
        </div>
      )}
      {p.replies.map((r, i) =>
        b.blocked.includes(r.name) ? null : (
          <div className="answer" key={i}>
            <strong>{r.name}</strong>
            <p>{r.text}</p>
            {r.name !== "You" ? (
              <button
                aria-pressed={!!r.thanks}
                onClick={() =>
                  patch(
                    p,
                    {
                      replies: p.replies.map((a, j) =>
                        i === j ? { ...a, thanks: !a.thanks } : a,
                      ),
                    },
                    r.thanks
                      ? "Recognition removed."
                      : "Marked helpful in this demo.",
                  )
                }
              >
                <ThumbsUp size={16} />
                {r.thanks ? copy("Helpful · 1") : copy("Mark helpful")}
              </button>
            ) : (
              <button
                onClick={() =>
                  patch(
                    p,
                    { replies: p.replies.filter((_, j) => i !== j) },
                    "Reply removed.",
                  )
                }
              >
                {copy("Delete reply")}
              </button>
            )}
          </div>
        ),
      )}
      {!p.closed && (
        <details>
          <summary>
            <MessagesSquare size={17} /> {copy("Add a reply")}
          </summary>
          <form
            className="boardForm"
            onSubmit={(e) => {
              e.preventDefault();
              if (!safe(reply)) {
                warn(true);
                return;
              }
              patch(
                p,
                {
                  replies: [...p.replies, { name: "You", text: reply.trim() }],
                },
                "Reply added to this tab.",
              );
              type("");
              warn(false);
            }}
          >
            <label>
              {copy("Your reply")}
              <textarea
                maxLength={350}
                required
                value={reply}
                placeholder="Use fictional details only"
                onChange={(e) => type(e.target.value)}
              />
            </label>
            {invalid && (
              <p role="alert">
                {copy("Enter a reply without contact details or links.")}
              </p>
            )}
            <button className="primary">{copy("Post reply")}</button>
          </form>
        </details>
      )}
      <div className="line controls">
        {own ? (
          <>
            <button
              onClick={() =>
                patch(
                  p,
                  { closed: !p.closed, offer: undefined },
                  p.closed ? "Post reopened." : "Resolved.",
                )
              }
            >
              {p.closed ? copy("Reopen") : copy("Mark resolved")}
            </button>
            {p.city && (
              <button
                onClick={() =>
                  patch(
                    p,
                    { city: "", offer: undefined },
                    "City and local invitation removed.",
                  )
                }
              >
                {copy("Hide city")}
              </button>
            )}
            <button
              onClick={() =>
                save(
                  { ...b, posts: b.posts.filter((t) => t.id !== p.id) },
                  "Post deleted.",
                )
              }
            >
              {copy("Delete post")}
            </button>
          </>
        ) : (
          <>
            <button onClick={() => flag(true)}>{copy("Report")}</button>
            <button
              onClick={() =>
                save(
                  { ...b, blocked: [...b.blocked, p.author] },
                  "Author hidden in this tab.",
                )
              }
            >
              {copy("Block")} {p.author}
            </button>
          </>
        )}
      </div>
      {report && (
        <Dialog title="Report and hide" close={() => flag(false)}>
          <form
            className="boardForm"
            onSubmit={(e) => {
              e.preventDefault();
              patch(
                p,
                { hidden: String(new FormData(e.currentTarget).get("reason")) },
                "Hidden in this tab. No report was sent.",
              );
              flag(false);
            }}
          >
            <p>
              {copy("Hide this example locally. Review it under Moderation.")}
            </p>
            <label>
              {copy("Reason")}
              <select name="reason">
                <option>Privacy concern</option>
                <option>Spam</option>
                <option>Harassment</option>
              </select>
            </label>
            <button className="primary">{copy("Hide post")}</button>
          </form>
        </Dialog>
      )}
    </article>
  );
}
export function Community({
  desk,
  page,
  title,
}: {
  desk: Desk;
  page: string;
  title: string;
}) {
  const copy = useCopy();

  const { board: b, save } = desk;
  const [modal, open] = useState(""),
    [group, groupBy] = useState(
      () =>
        cities.find(
          (c) => c === new URLSearchParams(window.location.search).get("city"),
        ) ?? "All groups",
    ),
    [kind, show] = useState("All posts"),
    [area, choose] = useState("All topics"),
    [search, setSearch] = useState("");
  const navigate = useNavigate(),
    location = useLocation();
  const feed = page === "community",
    help = page === "assistance";
  const cityMatch = (city: string) =>
    group === "All groups" || (city || "General") === group;
  const shown = b.posts.filter(
    (p) =>
      !p.hidden &&
      !b.blocked.includes(p.author) &&
      cityMatch(p.city) &&
      (!search.trim() || [p.title, p.body, p.topic, p.city].some(value => value?.toLowerCase().includes(search.trim().toLowerCase()))) &&
      (kind === "All posts" ||
        (kind === "My posts"
          ? p.author === "You"
          : kind === "Open requests"
            ? p.help && !p.closed
            : !p.help)),
  );
  const volunteers = people.filter(
    (v) =>
      cityMatch(v.city) &&
      (area === "All topics" || area === v.topic) &&
      !b.blocked.includes(v.name),
  );
  const close = () => open("");
  const register = () => open("Volunteer profile");
  const hidden = b.posts.filter((p) => p.hidden);
  const fromMarket = location.state?.equipment === true;
  return (
    <div className="community">
      <div className="board-head demo-board-head communityIntro">
      <div className="line">
        <span className="badge">{copy("Local demo · Fictional profiles")}</span>
        <button className="plain" onClick={() => open("Moderation")}>
          <Shield size={17} />
          {copy("Moderation")}
        </button>
      </div>
      <h1>{title}</h1>
      <p>
        {copy(
          "Use sample details only. Activity stays in this tab. No messages or emergency requests are sent.",
        )}
      </p>
      <nav aria-label="Community tools" className="line links">
        {!feed && (
          <Link className="secondary" to="/community">
            <MessagesSquare size={18} />
            {copy("Community")}
          </Link>
        )}
        {feed && (
          <button className="primary" onClick={() => open("Ask a question")}>
            <Plus size={18} />
            {copy("Ask a question")}
          </button>
        )}
        {!help && (
          <Link className="secondary" to="/assistance" state={{ city: group }}>
            <HandHeart size={18} />
            {copy("Request help")}
          </Link>
        )}
        {(feed || help) && (
          <Link className="secondary" to="/volunteers">
            <Users size={18} />
            {copy("Find volunteers")}
          </Link>
        )}
        {!feed && !help && (
          <button className="primary" onClick={register}>
            {b.profile ? copy("Edit profile") : copy("Become a volunteer")}
          </button>
        )}
      </nav>
      {feed && <div className="community-group-cards" aria-label="Support options">
        <Link to="/assistance?topic=Exam%20scribe"><strong>{copy("Request an exam scribe")}</strong><span>Exam access →</span></Link>
        <Link to="/assistance?topic=Travel%20companion"><strong>{copy("Request a travel companion")}</strong><span>Travel support →</span></Link>
        <Link to="/volunteers"><strong>{copy("Find volunteers")}</strong><span>Community help →</span></Link>
      </div>}
      </div>
      {desk.failed && (
        <p role="alert">
          {copy(
            "Tab storage unavailable or invalid. Changes may be lost on reload.",
          )}
        </p>
      )}
      <p role="status">{desk.notice}</p>
      {help ? (
        <section className="thread">
          <h2>
            {fromMarket
              ? copy("Ask about equipment")
              : copy("Describe the support you need")}
          </h2>
          <Compose
            help
            desk={desk}
            cityHint={location.state?.city}
            topicHint={fromMarket ? "Equipment" : location.state?.topic || ""}
            done={() => navigate("/community")}
          />
        </section>
      ) : (
        <>
          {!feed && b.profile && (
            <section className="thread">
              <h2>{copy("Your demo profile")}</h2>
              <p>
                {b.profile.city} · {b.profile.topic} · {b.profile.when}
              </p>
              <button
                onClick={() => {
                  const { profile, ...rest } = b;
                  save(
                    {
                      ...rest,
                      posts: b.posts.map((p) =>
                        p.offer === "You" ? { ...p, offer: undefined } : p,
                      ),
                    },
                    "Profile and offers removed.",
                  );
                }}
              >
                {copy("Remove profile and offers")}
              </button>
            </section>
          )}
          {feed && <label className="communitySearch">
            {copy("Search sample discussions")}
            <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={copy("Search by topic or keyword")} />
          </label>}
          <div className="line filters3">
            <Choice
              label={feed ? "Regional group" : "Volunteer location"}
              value={group}
              options={["All groups", ...cities, ...(feed ? ["General"] : [])]}
              change={groupBy}
            />
            {feed ? (
              <Choice
                label="Show"
                options={[
                  "All posts",
                  "Questions",
                  "Open requests",
                  "My posts",
                ]}
                value={kind}
                change={show}
              />
            ) : (
              <Choice
                label="Support topic"
                options={["All topics", ...topics]}
                value={area}
                change={choose}
              />
            )}
            <strong role="status">
              {feed
                ? shown.length + " posts"
                : volunteers.length + " volunteers"}
            </strong>
          </div>
          {feed ? (
            shown.length ? shown.map((p) => (
              <Thread key={p.id} post={p} desk={desk} register={register} />
            )) : <section className="thread communityEmpty"><h2>{copy("No matching sample posts")}</h2><p>{copy(kind === "My posts" ? "You may not have posted in this sample community yet. Clear filters to see other examples." : "Try another search or clear your filters.")}</p><button type="button" onClick={() => {setSearch("");groupBy("All groups");show("All posts");}}>{copy("Clear filters")}</button></section>
          ) : (
            <div className="cards">
              {volunteers.map((v) => (
                <article className="thread" key={v.name}>
                  <div className="person">
                    <b aria-hidden="true">{v.name[0]}</b>
                    {v.name}
                  </div>
                  <h2>{v.topic}</h2>
                  <p>
                    {v.city} · {v.when}
                  </p>
                  <p>{copy("Unverified demo volunteer")}</p>
                  <Link
                    to="/assistance"
                    state={{ city: v.city, topic: v.topic }}
                    className="secondary"
                  >
                    {copy("Request")} {v.topic.toLowerCase()} {copy("help")}
                  </Link>
                </article>
              ))}
            </div>
          )}
          {!feed && !volunteers.length && (
            <p className="thread">
              {copy("No matches. Try a different group or filter.")}
            </p>
          )}
        </>
      )}
      {feed && <DemoProfiles initiallyOpen />}
      {!feed && !help && <DemoProfiles volunteersOnly />}
      {modal && (
        <Dialog title={modal} close={close}>
          {modal === "Ask a question" ? (
            <Compose
              desk={desk}
              help={false}
              cityHint={group}
              topicHint=""
              done={() => {
                show("All posts");
                groupBy("All groups");
                close();
              }}
            />
          ) : modal === "Volunteer profile" ? (
            <Register desk={desk} done={close} />
          ) : (
            <>
              <p>
                {copy(
                  "Local moderation only. Hidden posts and blocked authors can be restored here.",
                )}
              </p>
              {!hidden.length && !b.blocked.length && (
                <p>{copy("Nothing hidden.")}</p>
              )}
              {hidden.map((p) => (
                <div key={p.id}>
                  <p>
                    {p.title} · {p.hidden}
                  </p>
                  <button
                    className="secondary"
                    onClick={() =>
                      desk.patch(p, { hidden: undefined }, "Post restored.")
                    }
                  >
                    {copy("Restore post")}
                  </button>
                </div>
              ))}
              {b.blocked.map((name) => (
                <button
                  className="secondary"
                  key={name}
                  onClick={() =>
                    save(
                      { ...b, blocked: b.blocked.filter((n) => n !== name) },
                      "Author unblocked.",
                    )
                  }
                >
                  {copy("Unblock")} {name}
                </button>
              ))}
              <details>
                <summary>{copy("Reset community demo")}</summary>
                <p>
                  {copy(
                    "Clear your posts, replies, profile and moderation changes in this tab.",
                  )}
                </p>
                <button
                  className="secondary"
                  onClick={() => {
                    save(seed, "Demo restored.");
                    close();
                  }}
                >
                  {copy("Confirm reset")}
                </button>
              </details>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}




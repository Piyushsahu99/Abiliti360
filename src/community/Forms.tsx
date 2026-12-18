import { useCopy } from "../copy";
import { useState } from "react";
import { cities, topics, safe, type Desk, type Post } from "./model";
export function Choice({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Compose({
  desk,
  help,
  cityHint,
  topicHint,
  done,
}: {
  desk: Desk;
  help: boolean;
  cityHint: string;
  topicHint: string;
  done: () => void;
}) {
  const copy = useCopy();

  const [city, setCity] = useState(
    cities.includes(cityHint) ? cityHint : cities[0],
  );
  const [topic, setTopic] = useState(
    topics.includes(topicHint) ? topicHint : help ? "Travel" : "Education",
  );
  const [share, allow] = useState(false),
    [error, warn] = useState(false);
  return (
    <form
      className="boardForm"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const title = String(data.get("title")).trim(),
          body = String(data.get("body")).trim();
        if (!safe(title) || !safe(body)) {
          warn(true);
          return;
        }
        const post: Post = {
          id: crypto.randomUUID(),
          title,
          body,
          author: "You",
          city: share ? city : "",
          topic,
          help,
          replies: [],
        };
        desk.save(
          { ...desk.board, posts: [post, ...desk.board.posts] },
          help
            ? "Demo request added. No one was contacted."
            : "Question added to this tab.",
        );
        done();
      }}
    >
      <p>
        {copy(
          "Use fictional details only. Leave out names, contact details, exact locations and medical information.",
        )}
      </p>
      <Choice label="Topic" options={topics} value={topic} change={setTopic} />
      <label>
        {help ? copy("What help do you need?") : copy("Your question")}
        <input
          required
          name="title"
          maxLength={100}
          defaultValue={
            help && topicHint === "Equipment"
              ? "Help finding assistive equipment"
              : ""
          }
        />
      </label>
      <label>
        {copy("Details")}
        <textarea
          required
          name="body"
          rows={3}
          maxLength={450}
          placeholder={
            help
              ? "Describe the task and preferred time…"
              : "Add a little context…"
          }
        />
      </label>
      <label className="consent">
        <input
          type="checkbox"
          checked={share}
          onChange={(e) => allow(e.target.checked)}
        />
        {copy("Show my city in the demo group")}
      </label>
      {share ? (
        <Choice
          label="Group city"
          options={cities}
          value={city}
          change={setCity}
        />
      ) : (
        <p>
          {copy("City hidden. Your post will appear in the general group.")}
        </p>
      )}
      {error && (
        <p role="alert">
          {copy(
            "Fill in both fields without phone numbers, email addresses or web links.",
          )}
        </p>
      )}
      <button className="primary">
        {help ? copy("Save help request") : copy("Post question")}
      </button>
    </form>
  );
}
export function Register({ desk, done }: { desk: Desk; done: () => void }) {
  const copy = useCopy();

  const p = desk.board.profile;
  const [city, place] = useState(p?.city || cities[0]),
    [topic, choose] = useState(p?.topic || topics[0]),
    [when, time] = useState(p?.when || "Weekends");
  return (
    <form
      className="boardForm"
      onSubmit={(e) => {
        e.preventDefault();
        desk.save(
          { ...desk.board, profile: { name: "You", city, topic, when } },
          "Demo volunteer profile saved.",
        );
        done();
      }}
    >
      <p>
        {copy(
          "Try volunteering under the alias “You”. No identity check or real registration takes place.",
        )}
      </p>
      <Choice
        label="Volunteer city"
        options={cities}
        value={city}
        change={place}
      />
      <Choice
        label="Support area"
        options={topics}
        value={topic}
        change={choose}
      />
      <Choice
        label="Availability"
        options={["Mornings", "Afternoons", "Evenings", "Weekends"]}
        value={when}
        change={time}
      />
      <label className="consent">
        <input type="checkbox" required />
        {copy("Include my city and availability in this tab’s demo profile.")}
      </label>
      <button className="primary">{copy("Save volunteer profile")}</button>
    </form>
  );
}

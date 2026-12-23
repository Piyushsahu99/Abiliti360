import { useIndex } from "./live";
import { useCopy } from "../copy";
import { useState } from "react";
import { applicationSteps, channels, type Channel } from "./data";
import { Dialog } from "../Dialog";
const key = "abiliti360.applications.v1";
type RecordItem = { id: string; source: string; role: string; stage: string };
export function read() {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (
      Array.isArray(list) &&
      list.every(
        (x) =>
          x &&
          typeof x.id === "string" &&
          typeof x.role === "string" &&
          (channels.some((c) => c.id === x.source) ||
            /^feed-[a-f0-9]{20}$/.test(x.source)) &&
          applicationSteps.includes(x.stage),
      )
    )
      return { list: list as RecordItem[], error: false };
  } catch {}
  return { list: [] as RecordItem[], error: true };
}
export function useTracker() {
  const [{ list, error }, set] = useState(read);
  const [selected, select] = useState<Channel>();
  const [message, say] = useState("");
  function update(next: RecordItem[], notice: string) {
    let failed = error;
    if (!failed)
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        failed = true;
      }
    set({ list: next, error: failed });
    say(notice);
  }
  return { list, error, update, selected, select, message };
}
type Store = ReturnType<typeof useTracker>;
export function AddApplication({
  store,
  done,
}: {
  store: Store;
  done: () => void;
}) {
  const copy = useCopy();

  const entry = store.selected;
  const [error, warn] = useState("");
  if (!entry) return null;
  return (
    <Dialog title="Track application" close={() => store.select(undefined)}>
      <form
        className="careerForm"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget),
            role = String(d.get("role")).trim();
          if (!role || /@|https?:|\d{10}/i.test(role)) {
            warn("Use a role title without contact details or links.");
            return;
          }
          if (
            store.list.some(
              (x) =>
                x.source === entry.id &&
                x.role.toLowerCase() === role.toLowerCase(),
            )
          ) {
            warn("Already tracked. Open My applications to change its stage.");
            return;
          }
          store.update(
            [
              {
                id: crypto.randomUUID(),
                source: entry.id,
                role,
                stage: String(d.get("stage")),
              },
              ...store.list,
            ],
            "Added to your tracker. No application was sent.",
          );
          store.select(undefined);
          done();
        }}
      >
        <p>{entry.title}</p>
        <p>
          {copy(
            "Only record the role and employer. Anyone using this browser profile can see your tracker.",
          )}
        </p>
        <label>
          {copy("Role and employer")}
          <input
            required
            name="role"
            maxLength={90}
            defaultValue={
              entry.imported
                ? (entry.title + " · " + entry.provider).slice(0, 90)
                : entry.deadline
                  ? entry.title
                  : ""
            }
            placeholder="Example · Research intern at ABC"
          />
        </label>
        <label>
          {copy("Application stage")}
          <select name="stage">
            {applicationSteps.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">{copy("Add to tracker")}</button>
      </form>
    </Dialog>
  );
}
export function Tracker({ store }: { store: Store }) {
  const { channels } = useIndex();
  const copy = useCopy();

  return (
    <section aria-label="My applications">
      <h2>{copy("My applications")}</h2>
      <p>
        {copy(
          "Manual records on this device. Changing a status does not submit or withdraw an application.",
        )}
      </p>
      {!store.list.length && (
        <p className="panel">
          {copy(
            "Your tracker is empty. Browse listings and select Track application to add a role.",
          )}
        </p>
      )}
      {store.list.map((t) => {
        const source = channels.find((c) => c.id === t.source);
        return (
          <article className="guide record" key={t.id}>
            <h3>{t.role}</h3>
            <p>
              {source
                ? source.title + " · " + source.area
                : copy("Listing no longer in the feed")}
            </p>
            <label>
              {copy("Stage for")} {t.role}
              <select
                value={t.stage}
                onChange={(e) =>
                  store.update(
                    store.list.map((x) =>
                      x.id === t.id ? { ...x, stage: e.target.value } : x,
                    ),
                    "Stage changed to " + e.target.value,
                  )
                }
              >
                {applicationSteps.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="opLine">
              {source && (
                <a href={source.sources[0][1]}>{copy("Open source ↗")}</a>
              )}
              <button
                onClick={() =>
                  store.update(
                    store.list.filter((x) => x.id !== t.id),
                    "Removed from this browser.",
                  )
                }
              >
                {copy("Remove record")}
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}

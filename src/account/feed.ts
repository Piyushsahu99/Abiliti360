import { fetchAuthSession } from "aws-amplify/auth";
import * as care from "../careApi";
import * as org from "../hub/portal";
import * as equipment from "../equipment/rentals";
import * as community from "../community/api";
import * as help from "../network/api";

export type Outcome =
  "given" | "received" | "lend" | "borrow" | "care" | "reply";
export type Update = {
  outcome?: Outcome;
  id: string;
  source: string;
  title: string;
  detail: string;
  path: string;
  urgent: boolean;
  unread: boolean;
};
type Row = Omit<Update, "source" | "unread"> & { unread?: boolean };
export const assistance = "Assistance";
const row = (
  id: string,
  title: string,
  detail: string,
  path: string,
  urgent = false,
  outcome?: Outcome,
): Row => ({ id, title, detail, path, urgent, outcome });
function due(day: string, today: string) {
  return day < today ? "Overdue" : day === today ? "Due today" : "Upcoming";
}
async function tasks() {
  const { boards, today } = await care.request("list", {});
  return boards.flatMap((b) => {
    const label = "Board " + b.label;
    if (b.state !== "Active")
      return b.state === "Confirm" && b.owner
        ? [
            row(
              b.label,
              "Caregiver ready to connect",
              label + " · Check the return code",
              "/caregivers",
              true,
            ),
          ]
        : [];
    return b.tasks.map((t) => {
      const state = t.done ? "Complete" : due(t.due, today);
      return row(
        t.key + state,
        t.title,
        label + " · " + state + " · " + t.due,
        "/caregivers",
        !t.done && t.due <= today,
        t.done ? "care" : undefined,
      );
    });
  });
}
async function rentals() {
  const today = equipment.today();
  type Gift = {
    id: string;
    title: string;
    status: string;
    mine: boolean;
    revision: number;
  };
  type Page = {
    items: Pick<
      equipment.Item,
      "id" | "title" | "status" | "mine" | "bookings"
    >[];
    donations?: Gift[];
    cursor: string | null;
  };
  const items: Page["items"] = [],
    gifts: Row[] = [];
  let cursor: string | null = null;
  do {
    const page: Page = await equipment.api({
      action: "list",
      activity: true,
      cursor,
    });
    items.push(...page.items);
    for (const d of page.donations || []) {
      const urgent = d.mine
        ? d.status === "Proposed"
        : ["Submitted", "Confirmed", "Inspection"].includes(d.status);
      const detail =
        d.status === "Proposed"
          ? d.mine
            ? "Review pickup proposal"
            : "Waiting for donor confirmation"
          : d.status === "Confirmed"
            ? "Pickup confirmed"
            : d.status === "Released free"
              ? "Released for free lending"
              : d.status;
      gifts.push(
        row(
          "gift:" + d.id + ":" + d.status + ":" + d.revision,
          d.title,
          "Second Life · " + detail,
          "/donate#gift-" + d.id,
          urgent,
        ),
      );
    }
    cursor = page.cursor;
  } while (cursor);
  return gifts.concat(
    items.flatMap((i) => {
      const results: Row[] = [];
      if (i.mine && ["Listed", "Rejected"].includes(i.status))
        results.push(
          row(
            i.id + i.status,
            i.title,
            "Your listing · " + i.status,
            "/equipment?view=mine#rent-listing-" + i.id,
          ),
        );
      for (const b of i.bookings) {
        const status =
          b.state === "Collected" ? "Return · " + due(b.end, today)
            : b.state === "Approved" && b.start === today ? "Approved · Handover today" : b.state;
        const urgent =
          (i.mine && ["Pending", "Return requested"].includes(b.state)) ||
          (b.state === "Approved" && b.start === today) ||
          (b.state === "Collected" && b.end <= today);
        results.push(
          row(
            b.id + status,
            i.title,
            (i.mine ? "Lending" : "Borrowing") +
              " · " +
              status +
              " · " +
              b.start +
              " – " +
              b.end,
            "/equipment?view=" + (i.mine ? "mine" : "requests") + "#rent-booking-" + b.id,
            urgent,
            b.state === "Returned" ? (i.mine ? "lend" : "borrow") : undefined,
          ),
        );
      }
      return results;
    }),
  );
}
async function discussions() {
  async function entries(view: "mine" | "shared", kind: "Post" | "Comment") {
    const rows: community.Entry[] = [];
    let cursor: string | null = null;
    do {
      const page = await community.list(view, kind, cursor);
      rows.push(...page.items);
      cursor = page.nextToken;
    } while (cursor);
    return rows;
  }
  const [posts, own] = await Promise.all([
    entries("mine", "Post"),
    entries("mine", "Comment"),
  ]);
  const titles = new Map(
    posts
      .filter((p) => p.state === "published")
      .map((p) => [p.id, p.data.title]),
  );
  const replies = titles.size ? await entries("shared", "Comment") : [];
  const mine = new Set(own.map((r) => r.id));
  const result = [...posts, ...own]
    .filter((p) => ["published", "rejected"].includes(p.state))
    .map((p) =>
      row(
        p.id + p.state,
        p.kind === "Post" ? p.data.title : "Your reply",
        p.state === "published" ? "Published" : "Declined",
        "/community",
        false,
        p.kind === "Comment" && p.state === "published" ? "reply" : undefined,
      ),
    );
  for (const r of replies) {
    const title = titles.get(r.data.postId);
    if (title && !mine.has(r.id) && r.state === "published")
      result.push(
        row(
          r.id,
          "New reply to " + title,
          "Open the discussion · " + r.created.slice(0, 10),
          "/community",
        ),
      );
  }
  return result;
}
async function organizations() {
  const { rows } = await org.send("list");
  return rows
    .filter((o) => o.mine)
    .flatMap((o) => [
      row(
        o.id + o.status,
        o.name,
        "Organization · " + o.status,
        "/organizations",
      ),
      ...o.listings.map((l) =>
        row(
          l.id + l.status,
          l.title,
          "Listing · " + l.status,
          "/organizations",
        ),
      ),
    ]);
}
async function hash(value: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function session() {
  const sub = (await fetchAuthSession()).tokens?.accessToken.payload.sub;
  return sub ? await hash(String(sub)) : "";
}
export async function collect(account: string) {
  let seen = "";
  const sources: [string, boolean, () => Promise<Row[]>][] = [
    [
      assistance,
      help.connected,
      async () => {
        const state = await help.network("list");
        seen = state.now;
        const completed = new Map(
          state.requests
            .filter((r) => r.status === "Completed" && (r.mine || r.assigned))
            .map((r) => [
              r.id,
              r.mine ? ("received" as const) : ("given" as const),
            ]),
        );
        return state.updates.map((n) => ({
          ...row(
            n.id + n.time,
            n.label,
            new Date(n.time).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
            }),
            n.label.startsWith("Your request") ? "/assistance" : "/volunteers",
            n.unread &&
              /New message|Awaiting confirmation|New match/.test(n.label),
          ),
          unread: n.unread,
          outcome: completed.get(n.id),
        }));
      },
    ],
    ["Care", care.configured, tasks],
    ["Equipment", equipment.connected, rentals],
    ["Community", community.connected, discussions],
    ["Organizations", org.connected, organizations],
  ];
  const failed: string[] = [];
  const batches = await Promise.all(
    sources
      .filter(([, on]) => on)
      .map(async ([source, , load]) => {
        try {
          const results = await load();
          return await Promise.all(
            results.map(async (item) => ({
              ...item,
              source,
              id: await hash(account + ":" + source + ":" + item.id),
              unread: item.unread ?? true,
            })),
          );
        } catch {
          failed.push(source);
          return [];
        }
      }),
  );
  return {
    rows: batches.flat(),
    seen,
    failed,
    available: sources
      .filter(([, on]) => on)
      .map(([name]) => name)
      .filter((name) => !failed.includes(name)),
  };
}
export async function readAssistance(seen: string) {
  await help.network("read", { seen });
}

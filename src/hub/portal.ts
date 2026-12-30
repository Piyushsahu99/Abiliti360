import { useState, useEffect, useRef } from "react";
import { useMemberSession } from "../account/useMemberProfile";
export type Post = {
  id: string;
  title: string;
  details: string;
  category: string;
  status: string;
  url: string;
  until: string;
  reports?: string[];
};
export type Org = {
  id: string;
  name: string;
  city: string;
  url: string;
  category: string;
  status: string;
  mine: boolean;
  version: number;
  listings: Post[];
};
type Board = { staff: boolean; rows: Org[]; cursor?: string | null };
const url =
  import.meta.env.VITE_ORG_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://02dxrlnwqc.execute-api.us-east-1.amazonaws.com/organizations"
    : "");
export const connected =
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/organizations$/.test(
    url,
  );
export class ServiceError extends Error {}
export async function send(action: string, data: object = {}, timeoutMs = 16000): Promise<Board> {
  const { fetchAuthSession } = await import("aws-amplify/auth");
  const token = (await fetchAuthSession()).tokens?.accessToken;
  if (!connected || !token)
    throw new ServiceError("Sign in again to continue.");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token.toString(),
    },
    body: JSON.stringify({ ...data, action }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = await response.json();
  if (!response.ok)
    throw new ServiceError(
      json.error || "Unable to update. Refresh or sign in again.",
    );
  return json;
}
type PortalView = "mine" | "moderation" | "published";

async function readBoard(view: PortalView, current: () => boolean): Promise<Board | undefined> {
  const rows = new Map<string, Org>();
  const seen = new Set<string>();
  const deadline = Date.now() + 30000;
  const maxPages = 40;
  let pages = 0;
  let cursor: string | undefined;
  let role: boolean | undefined;
  do {
    const remaining = deadline - Date.now();
    if (++pages > maxPages || remaining <= 0)
      throw new ServiceError("Too many results or a slow connection. Refresh or contact support.");
    const page: Board = await send("list", { scope: view, cursor }, Math.min(16000, remaining));
    if (!current()) return;
    // Never render a partial moderation queue if a role changes between pages.
    if (view === "moderation" && !page.staff) return { staff: false, rows: [] };
    if (role !== undefined && page.staff !== role) throw new ServiceError("Access changed. Refresh to continue.");
    role = page.staff;
    for (const row of page.rows) rows.set(row.id, row);
    cursor = page.cursor || undefined;
    if (cursor) {
      if (seen.has(cursor) || !/^[a-f0-9]{64}$/.test(cursor)) throw new ServiceError("Unable to read the next page. Refresh to retry.");
      seen.add(cursor);
    }
  } while (cursor);
  return { staff: role, rows: [...rows.values()] };
}

export function usePortal(active: boolean, view: PortalView = "published") {
  const requireStaff = view === "moderation";
  const { member, retry } = useMemberSession(
    active && !!import.meta.env.VITE_COGNITO_POOL_ID,
  );
  const scope = typeof member === "object" ? member : null;
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const sequence = useRef(0);
  const [snapshot, update] = useState<{ scope: NonNullable<typeof scope>; board: Board }>(),
    [error, warn] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  // A late request from a previous account cannot display its private queue.
  const board = scope && snapshot?.scope === scope ? snapshot.board : undefined;
  async function act(action: string, o?: Org, x?: Post, values: object = {}) {
    if (!scope || scopeRef.current !== scope) return false;
    if (requireStaff && action !== "list" && !board?.staff) return false;
    const request = ++sequence.current;
    const current = () => scopeRef.current === scope && sequence.current === request;
    wait(true);
    warn("");
    say("");
    // Never keep previously authorised moderation data visible during a fresh role check.
    if (requireStaff && action === "list") update(undefined);
    let saved = false;
    try {
      if (action !== "list") {
        await send(action, {
          ...values,
          id: o?.id,
          version: o?.version,
          item: x?.id,
        });
        if (!current()) return false;
        saved = true;
        say(
          action === "report"
            ? "Report submitted."
            : action === "register" || action === "post"
              ? "Submitted for review."
              : "Changes saved.",
        );
      }
      // Owner mutations reload one key. A moderation change may remove a row
      // on any page, so recheck access and refresh within the same bounded budget.
      const next = await readBoard(view, current);
      if (!next || !current()) return false;
      update({ scope, board: next });
      return true;
    } catch (e) {
      if (!current()) return false;
      if (requireStaff || board?.staff) update(undefined);
      warn(
        saved
          ? "Saved. Refresh to load the latest status."
          : e instanceof ServiceError
            ? e.message
            : "Unable to load organization listings. Try again.",
      );
      return saved;
    } finally {
      if (current()) wait(false);
    }
  }
  useEffect(() => {
    update(undefined);
    warn("");
    say("");
    if (scope) void act("list");
    else wait(false);
    return () => { sequence.current++; };
  }, [scope, view]);
  return { member, board, busy, error, notice, act, retry };
}


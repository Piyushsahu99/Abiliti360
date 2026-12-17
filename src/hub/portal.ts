import { useState, useEffect } from "react";
import { useMemberProfile } from "../account/useMemberProfile";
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
type Board = { staff: boolean; rows: Org[] };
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
export async function send(action: string, data: object = {}): Promise<Board> {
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
    signal: AbortSignal.timeout(16000),
  });
  const json = await response.json();
  if (!response.ok)
    throw new ServiceError(
      json.error || "Unable to update. Refresh or sign in again.",
    );
  return json;
}
export function usePortal(active: boolean) {
  const member = useMemberProfile(
    active && !!import.meta.env.VITE_COGNITO_POOL_ID,
  );
  const [board, update] = useState<Board>(),
    [error, warn] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  async function act(action: string, o?: Org, x?: Post, values: object = {}) {
    wait(true);
    warn("");
    say("");
    let saved = false;
    try {
      if (action !== "list") {
        await send(action, {
          ...values,
          id: o?.id,
          version: o?.version,
          item: x?.id,
        });
        saved = true;
        say(
          action === "report"
            ? "Report submitted."
            : action === "register" || action === "post"
              ? "Submitted for review."
              : "Changes saved.",
        );
      }
      update(await send("list"));
      return true;
    } catch (e) {
      warn(
        saved
          ? "Saved. Refresh to load the latest status."
          : e instanceof ServiceError
            ? e.message
            : "Unable to load organization listings. Try again.",
      );
      return saved;
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (typeof member === "object") void act("list");
  }, [member]);
  return { member, board, busy, error, notice, act };
}

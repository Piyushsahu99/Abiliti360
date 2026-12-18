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
export const configured =
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/caregivers$/.test(
    endpoint,
  );
export class Problem extends Error {}
export async function request(action: string, fields: object): Promise<Result> {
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

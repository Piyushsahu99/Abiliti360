import { fetchAuthSession } from "aws-amplify/auth";
import { enabled } from "../auth/client";
export type Row = {
  id: string;
  version: number;
  status: string;
  mine: boolean;
  venue: string;
  city: string;
  area: string;
  venueType?: string;
  latitude?: string;
  longitude?: string;
  day: string;
  time?: string;
  title?: string;
  organizer?: string;
  access: string[];
  note: string;
};
export type Board = { today: string; rows: Row[]; staff: boolean };
const url =
  import.meta.env.VITE_DISCOVERY_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://bhq66qwaqb.execute-api.us-east-1.amazonaws.com/discovery"
    : "");
export const connected =
  enabled &&
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/discovery$/.test(
    url,
  );
export class ServiceError extends Error {}
export async function send(action: string, data: object = {}): Promise<Board> {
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

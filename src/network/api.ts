import { fetchAuthSession } from "aws-amplify/auth";
import { enabled } from "../auth/client";
export const topics = [
  "Travel",
  "Education",
  "Digital access",
  "Equipment",
  "Events",
  "Exam scribe",
  "Travel companion",
];
export const specialistTasks: Record<string, string[]> = {
  "Exam scribe": ["Written exam", "Entrance exam", "Recruitment exam", "Other approved exam"],
  "Travel companion": ["Railway station", "Campus or exam centre", "Appointment", "Other planned trip"],
};
export const languages = ["Hindi", "English", "Other / discuss"];
export const durations = ["Up to 2 hours", "2-4 hours", "More than 4 hours", "Flexible / discuss"];
export const slots = ["Morning", "Afternoon", "Evening", "Flexible"];
export const day = (offset = 0) =>
  new Date(Date.now() + 19800000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
export type Match = {
  id: string;
  city: string;
  slot: string;
  topic: string;
  status: string;
  mine: boolean;
};
export type Volunteer = Match & {
  alias: string;
  revision: string;
  completed: number;
  average: number | null;
  reviews: number;
};
export const reportReasons = ["Unsafe conduct", "Harassment or discrimination", "Pressure for payment", "Did not attend", "Other safety concern"];
export type SafetyReport = {
  id: string; topic: string; reason: string; status: string; created: string; updated: string; mine: boolean; targetRole: string; canReview: boolean;
  targetProfile?: { id: string; alias: string; status: string; updated: string };
};
export type GroupState = { savedGroups: string[] };
export type Help = Match & {
  day: string;
  updated: string;
  task?: string;
  language?: string;
  duration?: string;
  assigned: boolean;
  reportable?: boolean;
  alias?: string;
  rating?: number;
  messages?: { mine: boolean; body: string }[];
};
export type State = {
  staff: boolean;
  now: string;
  profiles: Volunteer[];
  requests: Help[];
  reports?: SafetyReport[];
  updates: { id: string; time: string; label: string; unread: boolean }[];
};
const url =
  import.meta.env.VITE_NETWORK_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://5ex1d780g5.execute-api.us-east-1.amazonaws.com/network"
    : "");
export const connected =
  enabled &&
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/network$/.test(
    url,
  );
export class ServiceError extends Error {}
export async function network<T = State>(
  action: string,
  data: object = {},
): Promise<T> {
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

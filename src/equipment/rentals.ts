import { fetchAuthSession } from "aws-amplify/auth";
import { enabled } from "../auth/client";

export const categories = {
  chair: "Wheelchair",
  walker: "Walker",
  rollator: "Rollator / wheeled walker",
  scooter: "Knee scooter",
  bed: "Adjustable care bed",
  cane: "Walking or white cane",
  crutch: "Crutches",
  ramp: "Portable ramp",
  hearing: "Hearing aid",
  stretcher: "Stretcher",
  power: "Powered wheelchair",
  neck: "Neck support / cervical collar",
  lumbar: "Lumbar support belt",
  back: "Spinal / Taylor’s brace",
  knee: "Knee support",
  wrist: "Wrist splint",
  commode: "Commode / shower chair",
  transfer: "Transfer board or hoist",
  glasses: "AI glasses",
  braille: "Braille device",
  magnifier: "Handheld magnifier",
  display: "Refreshable Braille display",
  board: "Communication board",
  switch: "Adaptive switch",
  keyboard: "Large-key keyboard",
  alert: "Vibrating or visual alert",
  rail: "Grab bar",
  seat: "Raised toilet seat",
  cushion: "Wheelchair cushion",
  clock: "Talking clock",
  loop: "Hearing loop",
  cutlery: "Adapted cutlery",
  other: "Other assistive equipment",
};
export type Dates = { start: string; end: string };
export type Booking = Dates & {
  id: string;
  state:
    | "Pending"
    | "Approved"
    | "Cancelled"
    | "Declined"
    | "Collected"
    | "Return requested"
    | "Returned"
    | "Completed";
  checkedOn?: string;
  pickup?: string;
  preference?: "pickup" | "delivery";
  courier?: "owner" | "porter" | "uber" | "other";
  handoff?: "pickup" | "delivery";
  deliveryStatus?: "Preparing" | "Dispatched" | "Received";
  dispatchedAt?: string;
  receivedAt?: string;
};
export type Item = Dates & {
  photo?: string;
  charity?: boolean;
  confirmedOn?: string;
  id: string;
  title: string;
  city: string;
  area: string;
  shape: keyof typeof categories;
  rate: number;
  mode?: "rent" | "sale";
  organizationName?: string;
  condition: string;
  status: "In review" | "Listed" | "Paused" | "Rejected" | "Sold";
  mine: boolean;
  bookings: Booking[];
  reserved: Dates[];
};
const endpoint =
  import.meta.env.VITE_RENTAL_API ||
  (import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl"
    ? "https://d990ykqdf5.execute-api.us-east-1.amazonaws.com/rentals"
    : "");
export const connected =
  enabled &&
  /^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/rentals$/.test(
    endpoint,
  );
export const today = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export const formatDate = (value: string) =>
  new Date(value + "T00:00:00Z").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const days = ({ start, end }: Dates) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
export const amount = (rate: number) =>
  rate ? "₹" + rate.toLocaleString("en-IN") : "Free";
export class RentalError extends Error {}
export async function api<T>(body: object): Promise<T> {
  const token = (await fetchAuthSession()).tokens?.accessToken;
  if (!connected || !token)
    throw new RentalError("Sign in again to view your equipment.");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token.toString(),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(18000),
    redirect: "error",
    cache: "no-store",
  });
  if (response.status === 429) throw new RentalError("Too many requests. Wait a moment before trying again.");
  const result = await response.json();
  if (!response.ok)
    throw new RentalError(
      result.error || "Unable to connect. Refresh or sign in again.",
    );
  return result;
}
export async function listings() {
  const all: Item[] = [];
  let cursor: string | null = null;
  do {
    const page: { items: Item[]; cursor: string | null } = await api({
      action: "list",
      cursor,
    });
    all.push(...page.items);
    cursor = page.cursor;
  } while (cursor);
  return all;
}
export async function update(data: object) {
  return (await api<{ item: Item }>(data)).item;
}


// Capture a short-lived access token only in the sharing component's memory.
// This permits the tiny authenticated stop request to be queued on pagehide
// without awaiting Cognito. A browser can still discard the request; TTL applies.
export async function prepareTrackingStop() {
  const token = (await fetchAuthSession()).tokens?.accessToken;
  if (!connected || !token) throw new RentalError("Sign in again to share delivery location.");
  const authorization = "Bearer " + token.toString();
  return async (body: object): Promise<void> => {
    const response = await fetch(endpoint, {
      method: "POST", headers: {"content-type":"application/json", authorization},
      body: JSON.stringify(body), keepalive: true, redirect: "error", cache: "no-store",
    });
    if (!response.ok) throw new RentalError("Could not confirm location stop.");
  };
}

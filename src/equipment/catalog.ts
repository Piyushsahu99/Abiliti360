export const shapes = {
  chair:
    "M47 25l7 40h43l14 30h15M49 37H32M56 54h27v12M72 85a24 24 0 1 1-48 0 24 24 0 1 1 48 0M48 71v28M34 85h28M99 103a6 6 0 1 0 12 0 6 6 0 1 0-12 0M65 87h35l5 10",
  walker:
    "M35 105l9-65q2-10 10-10h12M92 105l-6-63q-2-12 9-12h16M44 46h42M41 65h49M66 30l6 60M111 30l9 60M31 105h8M88 105h8M116 90h8M68 90h8",
  cane: "M47 108l57-81M105 27q19-18 13 5l-16 14M60 89l-3 5M44 110l-1 2",
  stretcher:
    "M14 53h132M25 48V37h24l22 9h61v7M37 56l65 38M122 56L51 94M35 94h90M37 102a6 6 0 1 0 12 0 6 6 0 1 0-12 0M111 102a6 6 0 1 0 12 0 6 6 0 1 0-12 0",
  hearing:
    "M52 62C29 9 132 11 104 68L86 98q-21 25-30-1M67 55c4-23 40-9 20 10q-12 11-9 15M55 66l6 8M120 45q10 9 1 20M132 34q20 20 1 41",
  ramp: "M14 95l74-60h53l-74 60H14M67 95l1 9h75l-2-69M85 45h31M70 57h31M55 69h31M40 81h31",
  crutch:
    "M33 28h32M36 28l3 32 10 14 3 33M61 28l-4 32-8 14M39 50h19M49 107h7M92 28h32M94 28l3 32 10 14 3 33M119 28l-4 32-8 14M97 50h19M107 107h7",
};
export type Listing = {
  id: string;
  name: string;
  shape: keyof typeof shapes;
  city: string;
  area: string;
  km: number;
  owner: string;
  kind: string;
  condition: string;
  rate: number;
  delivery: boolean;
  wait: number;
};
export const catalog: Listing[] = [
  {
    id: "K1",
    name: "Folding wheelchair",
    shape: "chair",
    city: "Kanpur",
    area: "Civil Lines",
    km: 1.2,
    owner: "Sakhi Circle",
    kind: "Community",
    condition: "Good",
    rate: 0,
    delivery: true,
    wait: 0,
  },
  {
    id: "K2",
    name: "Adjustable walker",
    shape: "walker",
    city: "Kanpur",
    area: "Swaroop Nagar",
    km: 3.6,
    owner: "Northside Mobility",
    kind: "Supplier",
    condition: "Like new",
    rate: 45,
    delivery: true,
    wait: 0,
  },
  {
    id: "K3",
    name: "Folding white cane",
    shape: "cane",
    city: "Kanpur",
    area: "Kakadeo",
    km: 5.1,
    owner: "Udaan Group",
    kind: "NGO",
    condition: "New",
    rate: 0,
    delivery: false,
    wait: 0,
  },
  {
    id: "K4",
    name: "Transit wheelchair",
    shape: "chair",
    city: "Kanpur",
    area: "Kalyanpur",
    km: 8.4,
    owner: "Northside Mobility",
    kind: "Supplier",
    condition: "Good",
    rate: 120,
    delivery: true,
    wait: 0,
  },
  {
    id: "K5",
    name: "Portable stretcher",
    shape: "stretcher",
    city: "Kanpur",
    area: "Kidwai Nagar",
    km: 4.8,
    owner: "Care Collective",
    kind: "NGO",
    condition: "Good",
    rate: 0,
    delivery: false,
    wait: 3,
  },
  {
    id: "K6",
    name: "Portable ramp",
    shape: "ramp",
    city: "Kanpur",
    area: "Rawatpur",
    km: 6.7,
    owner: "Access Hub",
    kind: "Supplier",
    condition: "Good",
    rate: 90,
    delivery: true,
    wait: 0,
  },
  {
    id: "L1",
    name: "Manual wheelchair",
    shape: "chair",
    city: "Lucknow",
    area: "Hazratganj",
    km: 1.6,
    owner: "Access Circle",
    kind: "Community",
    condition: "Good",
    rate: 0,
    delivery: true,
    wait: 0,
  },
  {
    id: "L2",
    name: "Hearing aid",
    shape: "hearing",
    city: "Lucknow",
    area: "Gomti Nagar",
    km: 6.4,
    owner: "Sound Centre",
    kind: "Supplier",
    condition: "Refurbished",
    rate: 65,
    delivery: false,
    wait: 2,
  },
  {
    id: "L3",
    name: "Adjustable crutches",
    shape: "crutch",
    city: "Lucknow",
    area: "Indira Nagar",
    km: 4.5,
    owner: "Access Circle",
    kind: "Community",
    condition: "Good",
    rate: 0,
    delivery: false,
    wait: 0,
  },
  {
    id: "L4",
    name: "White cane",
    shape: "cane",
    city: "Lucknow",
    area: "Aliganj",
    km: 5,
    owner: "Steps Group",
    kind: "NGO",
    condition: "New",
    rate: 0,
    delivery: true,
    wait: 0,
  },
];
export function dateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export const stages = ["Pending", "Accepted", "Collected", "Returned"];
export type Ticket = {
  id: string;
  start: string;
  days: number;
  delivery: boolean;
  step: number;
};
const key = "abiliti360.equipment.v1";
export function readTickets(): Ticket[] {
  const data = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(data) ||
    !data.every(
      (t) =>
        t &&
        catalog.some((x) => x.id === t.id && (!t.delivery || x.delivery)) &&
        typeof t.delivery === "boolean" &&
        typeof t.start === "string" &&
        /^\d{4}-\d\d-\d\d$/.test(t.start) &&
        Number.isInteger(t.days) &&
        t.days >= 1 &&
        t.days <= 30 &&
        Number.isInteger(t.step) &&
        t.step >= 0 &&
        t.step < 4,
    )
  )
    throw Error();
  return data;
}
export function saveTickets(data: Ticket[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

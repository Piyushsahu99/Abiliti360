import { useState } from "react";

export const cities = ["Kanpur", "Lucknow"];
export const topics = ["Equipment", "Travel", "Education", "Digital access"];
export type Volunteer = {
  name: string;
  city: string;
  topic: string;
  when: string;
};
export const people: Volunteer[] = [
  { name: "Neha", city: "Kanpur", topic: "Equipment", when: "Weekends" },
  { name: "Kabir", city: "Kanpur", topic: "Travel", when: "Mornings" },
  { name: "Dev", city: "Lucknow", topic: "Equipment", when: "Afternoons" },
  { name: "Meera", city: "Lucknow", topic: "Education", when: "Evenings" },
  { name: "Sara", city: "Kanpur", topic: "Digital access", when: "Evenings" },
];
export type Post = {
  id: string;
  author: string;
  title: string;
  body: string;
  city: string;
  topic: string;
  help: boolean;
  replies: { name: string; text: string; thanks?: boolean }[];
  closed?: boolean;
  offer?: string;
  hidden?: string;
};
type Board = { posts: Post[]; profile?: Volunteer; blocked: string[] };
export const seed: Board = {
  blocked: [],
  posts: [
    {
      id: "a",
      author: "Riya",
      city: "Kanpur",
      topic: "Travel",
      help: true,
      title: "Can someone help me plan a step-free route?",
      body: "I’m visiting a new campus for an exam. I’d like help checking which entrance has a ramp before I travel.",
      replies: [],
    },
    {
      id: "b",
      author: "Arjun",
      city: "Lucknow",
      topic: "Education",
      help: false,
      title: "What should I ask before a campus visit?",
      body: "I use a wheelchair and want to check access to classrooms, labs and hostels. What else should I include?",
      replies: [
        {
          name: "Meera",
          text: "Ask for a route between buildings and check whether there’s a backup if a lift is out of service.",
        },
      ],
    },
    {
      id: "c",
      author: "Zoya",
      city: "Kanpur",
      topic: "Equipment",
      help: true,
      title: "Looking for a folding walker for the weekend",
      body: "Can anyone help compare free loans and rental options? Pickup would work for me.",
      replies: [],
    },
    {
      id: "d",
      author: "Sam",
      city: "",
      topic: "Digital access",
      help: false,
      title: "How do you make event posters accessible?",
      body: "Our student club wants everyone to be able to read the event schedule.",
      replies: [
        {
          name: "Sara",
          text: "Share the schedule as plain text alongside the image and include an accessible registration link.",
        },
      ],
    },
  ],
};
const key = "abiliti360.community.v1";
function load() {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return { board: seed, failed: false };
    const b: Board = JSON.parse(raw);
    if (
      Array.isArray(b.blocked) &&
      b.blocked.every((s) => typeof s === "string") &&
      Array.isArray(b.posts) &&
      b.posts.every(
        (p) =>
          p &&
          [
            p.id,
            p.author,
            p.title,
            p.body,
            p.city,
            p.topic,
            p.hidden ?? "",
            p.offer ?? "",
          ].every((s) => typeof s === "string") &&
          Array.isArray(p.replies) &&
          p.replies.every(
            (r) => typeof r.name === "string" && typeof r.text === "string",
          ),
      ) &&
      (!b.profile ||
        [b.profile.name, b.profile.topic, b.profile.city, b.profile.when].every(
          (s) => typeof s === "string",
        ))
    )
      return { board: b, failed: false };
  } catch {}
  return { board: seed, failed: true };
}
export function useBoard() {
  const [{ board, failed }, set] = useState(load);
  const [notice, say] = useState("");
  function save(next: Board, message: string) {
    let error = false;
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      error = true;
    }
    set({ board: next, failed: error });
    say(message);
  }
  function patch(post: Post, changes: Partial<Post>, message: string) {
    save(
      {
        ...board,
        posts: board.posts.map((p) =>
          p.id === post.id ? { ...p, ...changes } : p,
        ),
      },
      message,
    );
  }
  return { board, failed, save, notice, say, patch };
}
export type Desk = ReturnType<typeof useBoard>;
export function safe(text: string) {
  return (
    text.trim().length > 0 && !/@|https?:|www\.|(?:\d[\s().+-]*){7}/i.test(text)
  );
}

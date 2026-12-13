import { useState } from "react";
import { paths, mentors, goals, paceOptions } from "./catalog";
export type Plan = { done: number[]; answers: number[] };
export type Session = {
  who: number;
  track: number;
  language: string;
  format: string;
  date: string;
  goal: string;
  finished: boolean;
  rating?: string;
};
type Model = {
  track: number;
  pace: number;
  plans: Plan[];
  sessions: Session[];
};
export const ratings = ["Helpful", "Partly helpful", "Needs improvement"];
const key = "abiliti360.learning.v1";
const fresh = (): Model => ({
  track: 0,
  pace: 1,
  plans: paths.map(() => ({ done: [], answers: [] })),
  sessions: [],
});
const index = (n: number, length: number) =>
  Number.isInteger(n) && n >= 0 && n < length;
function validSession(s: Session) {
  const m = mentors[s.who];
  return (
    index(s.who, mentors.length) &&
    m.tracks.includes(s.track) &&
    m.languages.includes(s.language) &&
    m.formats.includes(s.format) &&
    goals.includes(s.goal) &&
    typeof s.date === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(s.date) &&
    Number.isFinite(Date.parse(s.date)) &&
    typeof s.finished === "boolean" &&
    (!s.rating || ratings.includes(s.rating))
  );
}
function load() {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { model: fresh(), failed: false };
    const m: Model = JSON.parse(raw);
    if (
      index(m.track, paths.length) &&
      index(m.pace, paceOptions.length) &&
      Array.isArray(m.plans) &&
      m.plans.length === paths.length &&
      m.plans.every(
        (p, i) =>
          Array.isArray(p.done) &&
          new Set(p.done).size === p.done.length &&
          p.done.every((n) => index(n, 5)) &&
          Array.isArray(p.answers) &&
          (!p.answers.length || p.answers.length === 3) &&
          p.answers.every((n, j) =>
            index(n, paths[i].lessons[j].choices.length),
          ),
      ) &&
      Array.isArray(m.sessions) &&
      m.sessions.every(validSession)
    )
      return { model: m, failed: false };
  } catch {}
  return { model: fresh(), failed: true };
}
export function useLearning() {
  const [{ model, failed }, set] = useState(load);
  function update(changes: Partial<Model>) {
    const next = { ...model, ...changes };
    let error = false;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      error = true;
    }
    set({ model: next, failed: error });
  }
  const plan = model.plans[model.track];
  function edit(changes: Partial<Plan>) {
    update({
      plans: model.plans.map((p, i) =>
        i === model.track ? { ...p, ...changes } : p,
      ),
    });
  }
  return { model, failed, update, plan, edit, path: paths[model.track] };
}
export type LearningStore = ReturnType<typeof useLearning>;
export function dayInIndia(offset = 0) {
  const d = new Date(Date.now() + 330 * 60000 + offset * 86400000);
  return d.toISOString().slice(0, 10);
}

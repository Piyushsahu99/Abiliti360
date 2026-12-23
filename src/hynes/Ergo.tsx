import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  chatSession,
  endpoint as assistant,
  geminiChat,
} from "../support/assistantApi";
import type { Agent } from "./agents";
const endpoint = import.meta.env.VITE_HYNES_API || "";
const hosted =
  /^https:\/\/[a-z0-9]{10}\.execute-api\.us-east-1\.amazonaws\.com\/hynes$/.test(
    endpoint,
  );
export function Ergo({
  task,
  hi,
  onAnswer,
}: {
  task: Agent["id"];
  hi: boolean;
  onAnswer: (text: string) => void;
}) {
  const [state, set] = useState("idle"),
    [result, show] = useState("");
  const live = useRef<AbortController | null>(null);
  useEffect(() => () => live.current?.abort(), []);
  if (!hosted && (endpoint || !geminiChat)) return null;
  const name = hosted ? "Amazon Ergo 1.0" : "Google Gemini";
  const t = (a: string, b: string) => (hi ? b : a);
  async function ask() {
    const control = new AbortController();
    live.current = control;
    set("busy");
    const timer = setTimeout(() => control.abort(), 28500);
    try {
      const token = await chatSession();
      if (!token) {
        set("login");
        return;
      }
      const r = await fetch(hosted ? endpoint : assistant, {
        method: "POST",
        signal: control.signal,
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token.toString(),
        },
        body: JSON.stringify({
          [hosted ? "agent" : "exercise"]: task,
          lang: hi ? "hi" : "en",
        }),
      });
      if (!r.ok) {
        set(r.status === 401 ? "login" : "error");
        return;
      }
      const { answer, provider } = await r.json();
      if (
        (hosted && provider !== "ergo") ||
        typeof answer !== "string" ||
        !answer.trim() ||
        answer.length > 1500
      )
        throw Error();
      if (control.signal.aborted) return;
      show(answer);
      onAnswer(answer);
      set("done");
    } catch {
      set("error");
    } finally {
      clearTimeout(timer);
    }
  }
  return (
    <div className="helpBox">
      <h3>Hynes · {name}</h3>
      <p>
        {t(
          "Optional for members. Send only the selected topic and language for a short practice exercise. Check AI suggestions with the provider.",
          "सदस्यों के लिए वैकल्पिक अभ्यास। सिर्फ़ चुना हुआ विषय और भाषा भेजी जाएगी। सुझाव की पुष्टि प्रदाता से करें।",
        )}
      </p>
      <button className="primary" disabled={state === "busy"} onClick={ask}>
        {t("Get a practice exercise", "अभ्यास बनाएँ")}
      </button>
      <p role="status">
        {state === "done" ? (
          result
        ) : state === "busy" ? (
          t("Preparing exercise…", "अभ्यास तैयार हो रहा है…")
        ) : state === "error" ? (
          t(
            `${name} is unavailable. Your local plan is still here.`,
            `${name} उपलब्ध नहीं है। आपकी योजना ऊपर है।`,
          )
        ) : state === "login" ? (
          <Link to="/account">{t("Sign in", "साइन इन करें")}</Link>
        ) : null}
      </p>
    </div>
  );
}

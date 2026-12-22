import { devicePlan, onDeviceAvailable } from "./devicePlan";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Keep forks and preview deployments disconnected unless explicitly configured.
const production =
  location.origin === "https://abiliti360.amplify.app" &&
  import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl" &&
  import.meta.env.VITE_COGNITO_CLIENT_ID === "6jcjk4h2lmeagd4nv4enr7j7q7";
const endpoint =
  import.meta.env.VITE_ASSISTANT_API ??
  (production
    ? "https://t3ke8seebi.execute-api.us-east-1.amazonaws.com/assistant"
    : "");
const provider =
  import.meta.env.VITE_ASSISTANT_API &&
  import.meta.env.VITE_ASSISTANT_PROVIDER === "Bedrock"
    ? "Amazon Bedrock"
    : "Google Gemini";
const hosted =
  /^https:\/\/[a-z0-9]{10}\.execute-api\.us-east-1\.amazonaws\.com\/assistant$/.test(
    endpoint,
  );

export function HostedPlan({
  ids,
  hi,
  onAnswer,
}: {
  ids: string[];
  hi: boolean;
  onAnswer: (text: string) => void;
}) {
  const [status, set] = useState<
    "idle" | "pending" | "login" | "error" | "limit" | "done"
  >("idle");
  const [answer, show] = useState("");
  const t = (en: string, h: string) => (hi ? h : en);
  const [local, setLocal] = useState(false);
  useEffect(() => {
    if (!hi) void onDeviceAvailable().then(setLocal);
  }, [hi]);
  if (!hosted && !local) return null;
  async function runLocal() {
    set("pending");
    try {
      const text = await devicePlan(ids);
      if (!text || text.length > 1500) throw Error();
      show(text);
      onAnswer(text);
      set("done");
    } catch {
      set("error");
    }
  }
  async function run() {
    if (!hosted || status === "pending") return;
    set("pending");
    try {
      const { fetchAuthSession } = await import("aws-amplify/auth");
      const token = (await fetchAuthSession()).tokens?.accessToken;
      if (!token) {
        set("login");
        return;
      }
      const response = await fetch(endpoint, {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(14500),
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token.toString(),
        },
        body: JSON.stringify({ topics: ids, lang: hi ? "hi" : "en" }),
      });
      if (!response.ok) {
        set(
          response.status === 429
            ? "limit"
            : response.status === 401
              ? "login"
              : "error",
        );
        return;
      }
      const { answer } = await response.json();
      if (typeof answer !== "string" || !answer.trim() || answer.length > 1500)
        throw Error();
      show(answer);
      onAnswer(answer);
      set("done");
    } catch {
      set("error");
    }
  }
  return (
    <section className="providerPlan">
      <h2>{t("AI guide summary", "गाइड का एआई सारांश")}</h2>
      {local && (
        <p>
          Use the AI built into your browser to summarise the public guides on
          this device. Check the original guides before acting.
        </p>
      )}
      {local && status !== "done" && (
        <button
          type="button"
          className="secondary"
          disabled={status === "pending"}
          onClick={runLocal}
        >
          Summarise on this device
        </button>
      )}
      {hosted && (
        <p>
          {t(
            `Optional for members. ${provider} receives public guide text only. Your search text is excluded. Check the original guides before acting.`,
            `सदस्यों के लिए वैकल्पिक। ${provider} को केवल सार्वजनिक गाइड का लेख मिलता है। आगे बढ़ने से पहले मूल गाइड देखें।`,
          )}
        </p>
      )}
      {hosted && status !== "done" && (
        <button
          type="button"
          className="secondary"
          disabled={status === "pending"}
          onClick={run}
        >
          {provider === "Google Gemini"
            ? t("Summarise with Gemini", "Gemini से सारांश बनाएँ")
            : t("Summarise with Bedrock", "Bedrock से सारांश बनाएँ")}
        </button>
      )}
      <div role="status" style={{ whiteSpace: "pre-line" }}>
        {status === "pending" &&
          t("Preparing your summary…", "सारांश बन रहा है…")}
        {status === "login" && (
          <Link to="/account">
            {t("Sign in to summarise guides", "सारांश के लिए लॉग इन करें")}
          </Link>
        )}
        {status === "limit" &&
          t(
            "Request limit reached. Use the guides below.",
            "अनुरोध सीमा पूरी हुई। नीचे गाइड देखें।",
          )}
        {status === "error" &&
          t(
            "Summary unavailable. Your local guides are still available below.",
            "सारांश नहीं बन पाया। नीचे गाइड उपलब्ध हैं।",
          )}
        {answer}
      </div>
    </section>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";

const endpoint = import.meta.env.VITE_ASSISTANT_API || "";
export const hosted =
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
      <p>
        {t(
          "Optional for members. Amazon Bedrock in the US processes public guide text only. Check the original guides before acting.",
          "सदस्यों के लिए वैकल्पिक। अमेरिका में Amazon Bedrock को केवल सार्वजनिक गाइड का लेख मिलता है। आगे बढ़ने से पहले मूल गाइड देखें।",
        )}
      </p>
      {status !== "done" && (
        <button
          type="button"
          className="secondary"
          disabled={status === "pending"}
          onClick={run}
        >
          {t("Summarise with Bedrock", "Bedrock से सारांश बनाएँ")}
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

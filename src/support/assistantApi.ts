// Keep forks and preview deployments disconnected unless explicitly configured.
const production =
  location.origin === "https://abiliti360.amplify.app" &&
  import.meta.env.VITE_COGNITO_POOL_ID === "us-east-1_GwVTRpTcl" &&
  import.meta.env.VITE_COGNITO_CLIENT_ID === "6jcjk4h2lmeagd4nv4enr7j7q7";
export const endpoint =
  import.meta.env.VITE_ASSISTANT_API ??
  (production
    ? "https://t3ke8seebi.execute-api.us-east-1.amazonaws.com/assistant"
    : "");
export const provider =
  import.meta.env.VITE_ASSISTANT_API &&
  import.meta.env.VITE_ASSISTANT_PROVIDER === "Bedrock"
    ? "Amazon Bedrock"
    : "Google Gemini";
export const hosted =
  /^https:\/\/[a-z0-9]{10}\.execute-api\.us-east-1\.amazonaws\.com\/assistant$/.test(
    endpoint,
  );

export const geminiChat = hosted && provider === "Google Gemini";

export async function chatSession() {
  const auth = await import("../auth/client");
  return auth.enabled ? (await auth.session()).tokens?.accessToken : undefined;
}

export async function geminiReply(
  question: string,
  context: { question: string; answer: string }[],
  hi: boolean,
  member: string,
  signal: AbortSignal,
) {
  const token = await chatSession();
  if (!geminiChat || !member || !token || token.payload.sub !== member)
    throw Error("session");
  const r = await fetch(endpoint, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token.toString(),
    },
    body: JSON.stringify({
      question,
      context,
      lang: hi ? "hi" : "en",
      adultConsent: true,
    }),
  });
  if (!r.ok) throw Error(r.status === 401 ? "session" : String(r.status));
  const { answer } = await r.json();
  if (typeof answer !== "string" || !answer.trim() || answer.length > 1500)
    throw Error();
  return answer;
}

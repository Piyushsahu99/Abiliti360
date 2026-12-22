import { topics } from "./guide";

type Session = {
  prompt: (text: string, opts: { signal: AbortSignal }) => Promise<string>;
  destroy: () => void;
};
const options = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};
const model = (
  window as Window & {
    LanguageModel?: {
      availability: (opts: typeof options) => Promise<string>;
      create: (
        opts: typeof options & { signal: AbortSignal },
      ) => Promise<Session>;
    };
  }
).LanguageModel;

export async function onDeviceAvailable() {
  try {
    return (await model?.availability(options)) === "available";
  } catch {
    return false;
  }
}
export async function devicePlan(ids: string[]) {
  if (!model) throw Error();
  const text = ids
    .map((id) => {
      const guide = topics.find((r) => r[0] === id);
      if (!guide) throw Error();
      return guide[2] + ". " + guide[4];
    })
    .join("\n");
  const signal = AbortSignal.timeout(30000);
  const session = await model.create({ ...options, signal });
  try {
    return (
      await session.prompt(
        "Write up to 80 words in plain English for a screen reader. Give numbered next steps using only the public guides below. Keep warnings. Do not invent links, deadlines or eligibility decisions.\n" +
          text,
        { signal },
      )
    ).trim();
  } finally {
    session.destroy();
  }
}

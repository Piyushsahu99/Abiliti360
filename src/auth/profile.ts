export const fields = {
  nickname: "Display name",
  language: "Preferred language",
  city: "City",
  region: "State or region",
  education: "Education interests",
  career: "Career interests",
};
export const reading = [
  "Use this device’s settings",
  "High contrast",
  "Larger text",
  "Reduced motion",
];
export type Profile = Record<keyof typeof fields, string> & {
  reading: string;
  voiceLanguage?: "hi" | "en" | "auto";
  voiceRate?: "slow" | "normal" | "fast";
  autoRead?: boolean;
  reminders: boolean;
};
export function readProfile(raw?: string): Profile | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const profile = {} as Profile;
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
      profile[key] =
        typeof data[key] === "string" ? data[key].trim().slice(0, 60) : "";
    }
    if (!profile.nickname) return null;
    profile.reading = reading.includes(data.reading)
      ? data.reading
      : reading[0];
    profile.reminders = data.reminders === true;
    profile.voiceLanguage = ["hi", "en"].includes(data.voiceLanguage)
      ? data.voiceLanguage
      : "auto";
    profile.voiceRate = ["slow", "fast"].includes(data.voiceRate)
      ? data.voiceRate
      : "normal";
    profile.autoRead = data.autoRead === true;
    return profile;
  } catch {
    return null;
  }
}

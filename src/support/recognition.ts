export type Recognition = {
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: (e: {
    results: ArrayLike<
      ArrayLike<{ transcript: string }> & { isFinal?: boolean }
    >;
  }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
};
type Engine = new () => Recognition;
const browser = window as Window & {
  SpeechRecognition?: Engine;
  webkitSpeechRecognition?: Engine;
};
export const Engine = browser.SpeechRecognition || browser.webkitSpeechRecognition;

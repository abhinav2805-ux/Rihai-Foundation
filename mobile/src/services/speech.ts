import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { languageOf } from "@/constants/languages";

type SpeechModule = (typeof import("expo-speech-recognition"))["ExpoSpeechRecognitionModule"];

const FALLBACK = languageOf("hi").speech;

/**
 * The phone's own speech-to-text. Expo Go does not contain it, and loading the library there would stop the app,
 * so it is loaded only where it exists. In Expo Go the microphone key of the keyboard still works.
 */
let loaded: SpeechModule | null | undefined;
function speech(): SpeechModule | null {
  if (loaded !== undefined) return loaded;
  const there =
    Platform.OS === "web"
      ? typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window)
      : !!requireOptionalNativeModule("ExpoSpeechRecognition");
  loaded = there ? (require("expo-speech-recognition") as typeof import("expo-speech-recognition")).ExpoSpeechRecognitionModule : null;
  return loaded;
}

export const canListen = () => {
  try {
    return !!speech()?.isRecognitionAvailable();
  } catch {
    return false;
  }
};

export type ListenProblem = "denied" | "network" | "nothing" | "failed";

/** Listens until the person stops talking or `stop` is called. The sound is not saved by the app or sent to our server. */
export async function listen(
  language: string,
  on: { text: (text: string) => void; end: () => void; problem: (problem: ListenProblem) => void }
): Promise<{ stop: () => void }> {
  const nothing = { stop: () => {} };
  const module = speech();
  if (!module) {
    on.problem("failed");
    on.end();
    return nothing;
  }
  const allowed = await module.requestPermissionsAsync();
  if (!allowed.granted) {
    on.problem("denied");
    on.end();
    return nothing;
  }

  let lang: string = languageOf(language).speech;
  let again = false;
  const start = () => module.start({ lang, interimResults: true, continuous: false, addsPunctuation: true });
  const listeners = [
    module.addListener("result", (event) => {
      const text = event.results[0]?.transcript;
      if (text) on.text(text);
    }),
    module.addListener("error", (event) => {
      // Not every phone listens in every language. Hindi is understood in all of our states.
      if (event.error === "language-not-supported" && lang !== FALLBACK) {
        lang = FALLBACK;
        again = true;
        return;
      }
      if (event.error === "aborted") return;
      on.problem(
        event.error === "not-allowed" ? "denied" : event.error === "network" ? "network" : event.error === "no-speech" ? "nothing" : "failed"
      );
    }),
    module.addListener("end", () => {
      if (again) {
        again = false;
        start();
        return;
      }
      listeners.forEach((listener) => listener.remove());
      on.end();
    }),
  ];
  start();
  return { stop: () => module.stop() };
}

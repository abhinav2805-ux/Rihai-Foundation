/**
 * Languages of the states the foundation works in. The server knows the same codes (backend/src/config/training.ts).
 * `speech`: what the phone listens in. Where phones have no listener for a language, Hindi is used.
 */
export const LANGUAGES = [
  { code: "hi", name: "हिन्दी", english: "Hindi", glyph: "अ", speech: "hi-IN" },
  { code: "en", name: "English", english: "English", glyph: "A", speech: "en-IN" },
  { code: "mr", name: "मराठी", english: "Marathi", glyph: "म", speech: "mr-IN" },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati", glyph: "ગ", speech: "gu-IN" },
  { code: "pa", name: "ਪੰਜਾਬੀ", english: "Punjabi", glyph: "ਪ", speech: "pa-Guru-IN" },
  { code: "ur", name: "اردو", english: "Urdu", glyph: "ا", speech: "ur-IN" },
  { code: "mai", name: "मैथिली", english: "Maithili", glyph: "मै", speech: "hi-IN" },
  { code: "bho", name: "भोजपुरी", english: "Bhojpuri", glyph: "भो", speech: "hi-IN" },
  { code: "raj", name: "राजस्थानी", english: "Rajasthani", glyph: "रा", speech: "hi-IN" },
  { code: "bgc", name: "हरियाणवी", english: "Haryanvi", glyph: "ह", speech: "hi-IN" },
  { code: "hne", name: "छत्तीसगढ़ी", english: "Chhattisgarhi", glyph: "छ", speech: "hi-IN" },
  { code: "gbm", name: "गढ़वळि", english: "Garhwali", glyph: "ग", speech: "hi-IN" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const languageOf = (code: string) => LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[0];

/** For lists in forms. */
export const LANGUAGE_OPTIONS = LANGUAGES.map((item) => ({ value: item.code as string, label: `${item.name} (${item.english})` }));

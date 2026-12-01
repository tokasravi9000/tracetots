/**
 * Worksheet content languages. Language and script are plain strings in the database,
 * so adding Marathi, Gujarati, Bengali, Tamil, Telugu or Kannada later only needs a row here
 * (set enabled: true), fonts in src/assets/fonts, and generators for it. No schema change.
 *
 * The site UI stays in English; only sheet content and titles use these languages.
 */
export type Script = "latin" | "devanagari" | "gujarati" | "bengali" | "tamil" | "telugu" | "kannada";

export type LanguageInfo = {
  code: string; // BCP 47
  name: string; // English name, used in the UI
  native: string; // name in its own script
  script: Script;
  enabled: boolean;
  /** Hub page for this language (null = no hub yet). */
  hub: string | null;
};

export const LANGUAGES = [
  { code: "en", name: "English", native: "English", script: "latin", enabled: true, hub: null },
  { code: "hi", name: "Hindi", native: "हिंदी", script: "devanagari", enabled: true, hub: "/hindi" },
  { code: "mr", name: "Marathi", native: "मराठी", script: "devanagari", enabled: false, hub: null },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", script: "gujarati", enabled: false, hub: null },
  { code: "bn", name: "Bengali", native: "বাংলা", script: "bengali", enabled: false, hub: null },
  { code: "ta", name: "Tamil", native: "தமிழ்", script: "tamil", enabled: false, hub: null },
  { code: "te", name: "Telugu", native: "తెలుగు", script: "telugu", enabled: false, hub: null },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", script: "kannada", enabled: false, hub: null },
] as const satisfies readonly LanguageInfo[];

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
export const ENABLED_LANGUAGES = LANGUAGES.filter((l) => l.enabled);
export const languageInfo = (code: string): LanguageInfo => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
export const scriptFor = (code: string): Script => languageInfo(code).script;
export const isEnabledLanguage = (code: string | undefined): code is LanguageCode =>
  Boolean(code && ENABLED_LANGUAGES.some((l) => l.code === code));

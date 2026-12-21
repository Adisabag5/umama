// Supported languages. Hebrew is the default and is written right-to-left.
export const LOCALES = ["he", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "he";

export const hasLocale = (value: string): value is Locale =>
  (LOCALES as readonly string[]).includes(value);

export const directionOf = (locale: Locale): "rtl" | "ltr" => (locale === "he" ? "rtl" : "ltr");

// Supported languages. Hebrew is the default and is written right-to-left.
export const locales = ["he", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "he";

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const directionOf = (locale: Locale): "rtl" | "ltr" =>
  locale === "he" ? "rtl" : "ltr";

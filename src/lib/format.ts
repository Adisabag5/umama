import type { Locale } from "@/i18n/config";

// Adi's kitchen is in Israel: "today" and the deadline are Israel time.
export const KITCHEN_TIME_ZONE = "Asia/Jerusalem";

const intlLocale: Record<Locale, string> = { he: "he-IL", en: "en-GB" };

// ₪45 for 4500, ₪45.50 for 4550.
export function formatPrice(agorot: number): string {
  const shekels = agorot / 100;
  return `₪${Number.isInteger(shekels) ? shekels : shekels.toFixed(2)}`;
}

// "יום רביעי 22:00" / "Wednesday 22:00", in Israel time.
export function formatDeadline(iso: string, lang: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[lang], {
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: KITCHEN_TIME_ZONE,
  }).format(new Date(iso));
}

// "18.12" / "18 Dec", for a YYYY-MM-DD date.
export function formatFriday(date: string, lang: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[lang], {
    day: "numeric",
    month: lang === "he" ? "numeric" : "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

import type { Locale } from "./locale";

// Adi's kitchen is in Israel: "today" and the deadline are Israel time.
export const KITCHEN_TIME_ZONE = "Asia/Jerusalem";

const intlLocale: Record<Locale, string> = { he: "he-IL", en: "en-GB" };

// Money the local way, from integer agorot (U-17): "₪45" / "₪45.50" in
// English, "45 ₪" / "45.50 ₪" in Hebrew. Whole shekels show no decimals.
// Direction marks are removed: the page sets the direction, and server and
// browser then render the very same text (no hydration mismatch).
export function formatPrice(agorot: number, lang: Locale): string {
  const whole = agorot % 100 === 0;
  return new Intl.NumberFormat(intlLocale[lang], {
    style: "currency",
    currency: "ILS",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  })
    .format(agorot / 100)
    .replace(/[\u200e\u200f\u061c]/g, "");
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

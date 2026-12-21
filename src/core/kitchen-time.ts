import { KITCHEN_TIME_ZONE } from "@/core/format";

// Helpers for the admin forms. Everything typed by Adi is checked again on
// the server; the database has its own checks on top.

export function text(form: FormData, name: string, max = 2000): string {
  return String(form.get(name) ?? "").trim().slice(0, max);
}

// "45" or "45.5" shekels → 4500 / 4550 agorot. Empty → null. Bad → NaN.
export function shekelsToAgorot(value: string): number | null {
  if (value === "") return null;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(value)) return NaN;
  return Math.round(Number(value) * 100);
}

export function agorotToShekels(agorot: number | null): string {
  return agorot === null ? "" : String(agorot / 100);
}

// A whole number ≥ 1, empty → null, bad → NaN.
export function positiveInt(value: string): number | null {
  if (value === "") return null;
  return /^\d{1,4}$/.test(value) && Number(value) > 0 ? Number(value) : NaN;
}

// "2026-12-16T22:00" in Israel time (a datetime-local field) → ISO timestamp.
export function israelLocalToIso(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  // Israel's offset at that moment (+2 in winter, +3 in summer).
  const offset = israelOffsetMinutes(new Date(asUtc));
  return new Date(asUtc - offset * 60_000).toISOString();
}

// ISO timestamp → "2026-12-16T22:00" in Israel time, for a datetime-local field.
export function isoToIsraelLocal(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KITCHEN_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

function israelOffsetMinutes(at: Date): number {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: KITCHEN_TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value; // "GMT+02:00"
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? "");
  if (!m) return 120;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

// Today's date in Israel, YYYY-MM-DD.
export function israelToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: KITCHEN_TIME_ZONE }).format(new Date());
}

// The next Friday on or after a YYYY-MM-DD date.
export function nextFriday(from: string): string {
  const d = new Date(`${from}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((5 - d.getUTCDay() + 7) % 7));
  return d.toISOString().slice(0, 10);
}

// YYYY-MM-DD plus n days.
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const DEFAULT_PICKUP_SLOTS = ["12:00–13:00", "13:00–14:00", "14:00–15:00"];

import { KITCHEN_TIME_ZONE } from "./format";

// Dates and times in Israel time, where Adi's kitchen is.

// "2026-12-16T22:00" in Israel time (a datetime-local field) → ISO timestamp.
export function israelLocalToIso(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  // The regex matched, so all five parts are there; the defaults never apply.
  const [y = 0, mo = 1, d = 1, h = 0, mi = 0] = m.slice(1).map(Number);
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
export function israelToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: KITCHEN_TIME_ZONE }).format(now);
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

// The first Friday on or after `today` that has no menu yet.
export function suggestFriday(today: string, taken: ReadonlySet<string>): string {
  let suggested = nextFriday(today);
  while (taken.has(suggested)) suggested = addDays(suggested, 7);
  return suggested;
}

// True for a YYYY-MM-DD date that is a Friday.
export function isFriday(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).getUTCDay() === 5;
}

import { KITCHEN_TIME_ZONE } from "./format";

// Dates and times in Israel time, where Adi's kitchen is.

// "2026-12-16T22:00" in Israel time (a datetime-local field) → ISO timestamp.
// Null for anything that isn't a real Israel time (U-07):
//   - not a calendar date or a time (2027-02-30, 24:00, 10:60) — never rolled over;
//   - a time skipped when the clocks go forward (e.g. 02:00–02:59 on 26 Mar 2027).
// A time that happens twice when the clocks go back (01:00–01:59 on
// 31 Oct 2027) is read as its first occurrence, so a deadline set then is
// never later than meant. The offsets come from the time zone database
// (Intl), never from a fixed "+2 in winter, +3 in summer".
export function israelLocalToIso(local: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  // The regex matched, so all three parts are there; the defaults never apply.
  const [, date = "", hh = "", mm = ""] = m;
  const h = Number(hh);
  const mi = Number(mm);
  if (!isCalendarDate(date) || h > 23 || mi > 59) return null;

  const [y = 0, mo = 1, d = 1] = date.split("-").map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  // Israel's offset on either side of this wall-clock time; around a clock
  // change they differ. Each offset that maps back to the same wall-clock
  // time is a real reading of it.
  const offsets = new Set([
    israelOffsetMinutes(new Date(asUtc - DAY_MS)),
    israelOffsetMinutes(new Date(asUtc + DAY_MS)),
  ]);
  const instants = [...offsets]
    .map((offset) => asUtc - offset * 60_000)
    .filter((t) => isoToIsraelLocal(new Date(t).toISOString()) === local)
    .sort((a, b) => a - b);
  const first = instants[0];
  return first === undefined ? null : new Date(first).toISOString();
}

const DAY_MS = 24 * 60 * 60_000;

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

// Israel's offset from UTC at a moment, in minutes, from the time zone database.
function israelOffsetMinutes(at: Date): number {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: KITCHEN_TIME_ZONE,
    timeZoneName: "longOffset",
  })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value; // "GMT+02:00"
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? "");
  if (!m) throw new Error("The time zone database has no offset for Israel.");
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

// True for a real calendar date written YYYY-MM-DD (2028-02-29 yes,
// 2027-02-29 and 2027-04-31 no).
export function isCalendarDate(date: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  return check.getUTCFullYear() === y && check.getUTCMonth() === mo - 1 && check.getUTCDate() === d;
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

// True for a real YYYY-MM-DD date that is a Friday (never one that only
// rolls over onto a Friday, like 2027-09-31).
export function isFriday(date: string): boolean {
  return isCalendarDate(date) && new Date(`${date}T00:00:00Z`).getUTCDay() === 5;
}

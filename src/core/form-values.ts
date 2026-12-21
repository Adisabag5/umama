// Number fields of the admin forms. Everything typed by Adi is checked again
// on the server; the database has its own checks on top.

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

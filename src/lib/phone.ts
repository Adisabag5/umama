// Israeli mobile numbers, as clients type them: "050-123-4567", "0501234567",
// "+972 50 123 4567", "972501234567". Returns "+972501234567", or null when
// it isn't an Israeli mobile number (05X followed by 7 digits).
export function normalizeIsraeliMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  let national: string;
  if (digits.startsWith("+972")) national = digits.slice(4);
  else if (digits.startsWith("00972")) national = digits.slice(5);
  else if (digits.startsWith("972")) national = digits.slice(3);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else return null;
  if (national.startsWith("0")) national = national.slice(1); // "+972 050…"
  return /^5\d{8}$/.test(national) ? `+972${national}` : null;
}

// "+972501234567" → "050-123-4567", for messages people read.
export function formatIsraeliMobile(e164: string): string {
  const n = `0${e164.slice(4)}`;
  return `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}`;
}

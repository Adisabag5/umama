import "server-only";

// Server logs (the standard, CA-14): an allowlist. A log line carries the
// operation's name and an error code — never a provider's message, an
// exception object, personal data, tokens or form contents. Supabase
// messages can quote the values that failed (a phone number, a name), so
// they are never logged.
//
//   logFailure("saveDish", error)            → {"operation":"saveDish","code":"23505"}
//   logFailure("placeOrder", e, "unreachable")

// From an error object, only Postgres SQLSTATEs (23505), PostgREST codes
// (PGRST116) and HTTP statuses (404) count: a provider's own `code` field
// could hold anything. Our own codes (snake_case) are passed explicitly.
const PROVIDER_CODE = /^(?:[0-9A-Z]{5}|PGRST\d{3}|\d{3})$/;
const OWN_CODE = /^[a-z][a-z0-9_]{0,39}$/;

export function errorCode(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    for (const key of ["code", "statusCode", "status"] as const) {
      const value = (error as Record<string, unknown>)[key];
      const text = typeof value === "number" ? String(value) : value;
      if (typeof text === "string" && PROVIDER_CODE.test(text)) return text;
    }
  }
  return "unknown";
}

export function logFailure(operation: string, error?: unknown, code?: string): void {
  console.error(
    JSON.stringify({
      level: "error",
      operation,
      code: code && OWN_CODE.test(code) ? code : errorCode(error),
    }),
  );
}

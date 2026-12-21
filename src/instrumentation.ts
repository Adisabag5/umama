// Runs once when the server starts, before it serves anything: checks the
// settings (server/env.ts) so a missing one fails the start, not a request.
export async function register() {
  await import("@/server/env");
}

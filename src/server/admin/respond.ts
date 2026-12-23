import "server-only";
import type { AdminReadError } from "@/core/admin-queries";
import { ReadFailedError } from "@/server/supabase/read";
import { checkAdmin, type AdminSupabase } from "./session";

// Never kept by the browser's or anyone else's HTTP cache: orders hold
// clients' names and phones. The page's own memory is the only cache.
const HEADERS = { "Cache-Control": "private, no-store" };

const failed = (code: AdminReadError, status: number) =>
  Response.json({ error: code }, { status, headers: HEADERS });

// One admin read as an HTTP answer: checks the admin first, then reads. The
// proxy doesn't run for /api, so this check is the only gate here, plus the
// database's own rules. A null result is a 404.
export async function respondToAdmin(
  read: (supabase: AdminSupabase) => Promise<unknown>,
): Promise<Response> {
  const check = await checkAdmin();
  if (!check.ok) {
    if (check.reason === "signed_out" || check.reason === "not_admin") {
      return failed(check.reason, 401);
    }
    return failed("read_failed", 503);
  }
  try {
    const data = await read(check.supabase);
    if (data === null) return new Response(null, { status: 404, headers: HEADERS });
    return Response.json(data, { headers: HEADERS });
  } catch (error) {
    // Already logged where it failed (server/supabase/read.ts).
    if (error instanceof ReadFailedError) return failed("read_failed", 503);
    throw error;
  }
}

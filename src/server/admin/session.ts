import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { serverSupabase, type RpcResult } from "@/server/supabase/server";

// Every admin page, admin action and admin read endpoint starts here.
// getUser() asks Supabase to confirm the session, so a forged cookie doesn't
// get through; the database checks is_admin() again on every row (0003).
declare const verifiedAdmin: unique symbol;

// Supabase as a verified admin. Only checkAdmin() makes one, so a server/admin
// read or write that takes it as its first argument cannot run without the
// check — and the check runs once per request.
export type AdminSupabase = Awaited<ReturnType<typeof serverSupabase>> & {
  readonly [verifiedAdmin]: true;
};

export type AdminCheck =
  | { ok: true; supabase: AdminSupabase }
  | { ok: false; reason: "signed_out" | "not_admin" | "session_check_failed" }
  | { ok: false; reason: "admin_check_failed"; signOut: () => Promise<unknown> };

// The two _check_failed reasons: Supabase couldn't answer. Nobody is let in,
// but it says nothing about the session, so a read in the background doesn't
// end it.
export async function checkAdmin(): Promise<AdminCheck> {
  const supabase = await serverSupabase();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (!user) {
    // No status, 0 or 5xx: no real answer about the session came back.
    const unanswered =
      userError?.name === "AuthRetryableFetchError" || (userError?.status ?? 0) >= 500;
    return { ok: false, reason: unanswered ? "session_check_failed" : "signed_out" };
  }

  const { data: isAdmin, error } = (await supabase.rpc("is_admin")) as RpcResult;
  const signOut = () => supabase.auth.signOut();
  if (error) return { ok: false, reason: "admin_check_failed", signOut };
  if (isAdmin !== true) {
    await signOut();
    return { ok: false, reason: "not_admin" };
  }
  return { ok: true, supabase: supabase as AdminSupabase };
}

// For pages and actions: Supabase as Adi, or off to the sign-in page.
// cache() only saves repeat lookups while one page renders; it is not the check.
export const requireAdmin = cache(async (): Promise<AdminSupabase> => {
  const check = await checkAdmin();
  if (check.ok) return check.supabase;
  if (check.reason === "admin_check_failed") await check.signOut();
  const notAdmin = check.reason === "not_admin" || check.reason === "admin_check_failed";
  redirect(notAdmin ? "/admin/login?error=not_admin" : "/admin/login");
});

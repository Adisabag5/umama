import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { serverSupabase, type RpcResult } from "@/server/supabase/server";

// Every admin page, admin action and server/admin operation starts with this.
// It returns Supabase as Adi, or sends anyone else to the sign-in page.
// getUser() asks Supabase to confirm the session, so a forged cookie doesn't
// get through; the database checks is_admin() again on every row (0003).
// cache() only saves repeat lookups while one page renders; it is not the check.
declare const verifiedAdmin: unique symbol;

// Supabase as a verified admin. Only requireAdmin() makes one, so a server/admin
// write that takes it as its first argument cannot run without the check —
// and the check runs once per action (React cache() does nothing in actions).
export type AdminSupabase = Awaited<ReturnType<typeof serverSupabase>> & {
  readonly [verifiedAdmin]: true;
};

export const requireAdmin = cache(async (): Promise<AdminSupabase> => {
  const supabase = await serverSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin, error } = (await supabase.rpc("is_admin")) as RpcResult;
  if (error || isAdmin !== true) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=not_admin");
  }
  return supabase as AdminSupabase;
});

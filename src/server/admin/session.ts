import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { serverSupabase, type RpcResult } from "@/server/supabase/server";

// Every admin page, admin action and server/admin operation starts with this.
// It returns Supabase as Adi, or sends anyone else to the sign-in page.
// getUser() asks Supabase to confirm the session, so a forged cookie doesn't
// get through; the database checks is_admin() again on every row (0003).
// cache() only saves repeat lookups while one page renders; it is not the check.
export const requireAdmin = cache(async () => {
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
  return supabase;
});

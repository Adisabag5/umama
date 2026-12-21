import "server-only";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/server/supabase/server";

// Every admin page and admin action starts with this. It returns Supabase as
// Adi, or sends anyone else to the sign-in page. getUser() asks Supabase to
// confirm the session, so a forged cookie doesn't get through.
export async function requireAdmin() {
  const supabase = await serverSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=not_admin");
  }
  return supabase;
}

import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import { serverSupabase } from "@/server/supabase/server";

// Signs Adi in with email and password (Supabase Auth; sign-ups are off).
// Whether the account is an admin is checked by requireAdmin on every page.
export async function signInWithPassword(
  email: string,
  password: string,
): Promise<ActionResult<null, "wrong_credentials">> {
  const supabase = await serverSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? fail("wrong_credentials") : ok(null);
}

export async function signOutAdmin(): Promise<void> {
  const supabase = await serverSupabase();
  await supabase.auth.signOut();
}

"use server";

import { redirect } from "next/navigation";
import { serverSupabase } from "@/server/supabase/server";

export type SignInState = { error: string | null };

export async function signIn(
  _prev: SignInState,
  form: FormData,
): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "צריך אימייל וסיסמה." };

  const supabase = await serverSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "האימייל או הסיסמה לא נכונים." };
  redirect("/admin");
}

export async function signOut() {
  const supabase = await serverSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

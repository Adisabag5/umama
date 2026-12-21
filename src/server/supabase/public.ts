import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "@/server/env";

// Supabase as the public sees it (the publishable key). The access rules in
// supabase/migrations/0001_init.sql limit it to active dishes and published
// menus. Used on the server to read the menu; holds no sign-in.
export function publicSupabase() {
  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    requireEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

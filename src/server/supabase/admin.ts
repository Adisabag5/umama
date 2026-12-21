import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "@/server/env";

// Supabase with the SECRET key: skips every access rule. Server code only
// (the "server-only" import makes the build fail if a browser file imports
// this). Used to save orders and clients, after the server has checked the
// order and worked out the prices itself.
export function adminSupabase() {
  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    requireEnv("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

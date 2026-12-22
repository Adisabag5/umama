import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env, supabaseSecretKey } from "@/server/env";

// Supabase with the SECRET key: skips every access rule. Server code only
// (the "server-only" import makes the build fail if a browser file imports
// this). Used to save orders and clients, after the server has checked the
// order and worked out the prices itself.
export function adminSupabase() {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

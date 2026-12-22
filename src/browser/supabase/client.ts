import "client-only";
import { createBrowserClient } from "@supabase/ssr";
import type { PublicSupabaseConfig } from "@/core/public-config";

// Supabase in the browser, as the signed-in user (reads the session cookie).
// Used on the admin page only, to upload dish photos straight to storage.
// The address and key come from the server (server/supabase/public.ts).
export function browserSupabase(config: PublicSupabaseConfig) {
  return createBrowserClient(config.url, config.publishableKey);
}

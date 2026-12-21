import "client-only";
import { createBrowserClient } from "@supabase/ssr";

// Supabase in the browser, as the signed-in user (reads the session cookie).
// Used on the admin page only, to upload dish photos straight to storage.
export function browserSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

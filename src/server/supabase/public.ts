import "server-only";
import { createClient } from "@supabase/supabase-js";
import { dishPhotoName } from "@/core/dish-photo";
import type { PublicSupabaseConfig } from "@/core/public-config";
import { env } from "@/server/env";

// Supabase as the public sees it (the publishable key). The access rules in
// supabase/migrations/0001_init.sql limit it to active dishes and published
// menus. Used on the server to read the menu; holds no sign-in.
export function publicSupabase() {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// The public address and key, for the browser client (browser/supabase).
export function publicSupabaseConfig(): PublicSupabaseConfig {
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

// The file name of a dish photo uploaded to this project's storage, or null
// for any other URL (core/dish-photo.ts).
export function ownDishPhotoName(url: string): string | null {
  return dishPhotoName(url, env.NEXT_PUBLIC_SUPABASE_URL);
}

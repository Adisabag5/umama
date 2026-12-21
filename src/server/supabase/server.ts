import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { env } from "@/server/env";

// Supabase as the signed-in user (Adi on the admin page). The session lives in
// cookies; the access rules in supabase/migrations/0003 give an admin full
// access. Use in server components and server actions.
export async function serverSupabase() {
  // Signed-in pages are always built per request. Saying so up front stops
  // Next.js from trying to prerender past this point (Supabase reads the
  // clock to check the session's expiry).
  await connection();
  const cookieStore = await cookies();
  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(toSet) {
          // Server components can't set cookies; the proxy keeps the session
          // fresh, so ignoring this here is safe. Server actions can and do.
          try {
            for (const { name, value, options } of toSet) {
              cookieStore.set(name, value, options);
            }
          } catch {}
        },
      },
    },
  );
}

// The result of a database function (rpc). The client has no generated
// database types, so the data is `unknown` until the caller checks it.
export type RpcResult = { data: unknown; error: { message: string } | null };

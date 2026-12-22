import "server-only";
import { z } from "zod";

// The only place that reads process.env (see the standard, DA-4).
// next.config.ts is the one exception: it loads before the app (CLAUDE.md).
//
// Public settings are checked when this file first loads, so a missing one
// stops the app with a clear message instead of failing deep inside Supabase.
// The secret key is checked only where it is used (supabaseSecretKey) and
// when a server starts (checkServerSettings) — never during the build, so a
// build and the public menu don't depend on the admin secret.
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // Adi's WhatsApp number, digits only. Empty: the order page says Adi will
  // be in touch instead of showing the WhatsApp button.
  NEXT_PUBLIC_WHATSAPP_NUMBER: z
    .string()
    .optional()
    .transform((v) => (v ?? "").replace(/\D/g, "") || null),
});

function missing(names: string[]): Error {
  // Names only, never values.
  return new Error(
    `Missing or invalid settings: ${names.join(", ")}. Add them to .env.local (see .env.example) and to Vercel's environment variables.`,
  );
}

const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
});

if (!parsed.success) {
  throw missing([...new Set(parsed.error.issues.map((i) => i.path.join(".")))]);
}

export const env = parsed.data;

// Secret: server only, never in the browser. Skips every access rule.
export function supabaseSecretKey(): string {
  const key = z.string().min(1).safeParse(process.env.SUPABASE_SECRET_KEY);
  if (!key.success) throw missing(["SUPABASE_SECRET_KEY"]);
  return key.data;
}

// Called by instrumentation.ts when a server starts, so a missing secret
// fails the start rather than the first order. Skipped while building.
export function checkServerSettings(): void {
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  supabaseSecretKey();
}

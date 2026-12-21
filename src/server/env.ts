import "server-only";
import { z } from "zod";

// The only place that reads process.env (see the standard, DA-4). Every
// setting is checked once, when the server starts (instrumentation.ts) and
// when the build collects pages, so a missing one stops the app with a clear
// message instead of failing somewhere deep inside Supabase.
// next.config.ts is the one exception: it loads before the app (CLAUDE.md).
const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // Secret: server only, never in the browser. Skips every access rule.
  SUPABASE_SECRET_KEY: z.string().min(1),
  // Adi's WhatsApp number, digits only. Empty: the order page says Adi will
  // be in touch instead of showing the WhatsApp button.
  NEXT_PUBLIC_WHATSAPP_NUMBER: z
    .string()
    .optional()
    .transform((v) => (v ?? "").replace(/\D/g, "") || null),
});

const parsed = schema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
});

if (!parsed.success) {
  // Names only, never values.
  const names = [...new Set(parsed.error.issues.map((i) => i.path.join(".")))];
  throw new Error(
    `Missing or invalid settings: ${names.join(", ")}. Add them to .env.local (see .env.example) and to Vercel's environment variables.`,
  );
}

export const env = parsed.data;

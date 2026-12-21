import "server-only";
// Reads a setting from .env.local (or Vercel's settings) and says clearly
// which one is missing, instead of failing somewhere deep inside Supabase.
export function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing ${name}. Add it to .env.local (see .env.example) and to Vercel's environment variables.`,
    );
  }
  return value;
}

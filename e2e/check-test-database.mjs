// Run by playwright.config.ts before anything starts (U-03). Browser tests
// may write (orders, admin saves), so they run only against a database that
// proves it is a throwaway test database: it must answer with the marker row
// from supabase/test-db/test-database-marker.sql, which production never has.
// A flag or a URL alone is not proof.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function refuse(why) {
  console.error(
    `E2E refused: ${why}\nStart the throwaway stack and use its settings:\n` +
      `  eval "$(supabase/test-db/stack.sh up | sed 's/^/export /')" && pnpm e2e`,
  );
  process.exit(1);
}

if (!url || !key || !process.env.SUPABASE_SECRET_KEY) {
  refuse(
    "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY must be set in the environment (never read from .env.local).",
  );
}

let rows;
try {
  const res = await fetch(`${url}/rest/v1/umama_test_database?select=marked_at`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  rows = res.ok ? await res.json() : null;
} catch {
  rows = null;
}
if (!Array.isArray(rows) || rows.length !== 1) {
  refuse("the configured Supabase is not marked as a test database.");
}

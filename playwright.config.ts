import { execFileSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against a production build (`pnpm build && pnpm start`)
// that uses a throwaway test database — never production (U-03, CA-13, TE-3).
//
// Before anything starts, e2e/check-test-database.mjs checks that the Supabase
// settings in the environment answer with the test-database marker, and stops
// otherwise. The settings must come from the environment (supabase/test-db/
// stack.sh up prints them); the server below gets exactly those, so nothing
// falls back to .env.local (production).
execFileSync(process.execPath, ["e2e/check-test-database.mjs"], { stdio: "inherit" });
execFileSync(process.execPath, ["e2e/seed-test-menu.mjs"], { stdio: "inherit" });

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: `${baseURL}/he`,
    // Always a fresh server: one already running could be using production.
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY ?? "",
      NEXT_PUBLIC_WHATSAPP_NUMBER: "",
    },
  },
});

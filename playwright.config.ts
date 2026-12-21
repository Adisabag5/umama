import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against a production build (`pnpm build && pnpm start`).
//
// They need their own Supabase project with test data (TE-3, CA-13): the
// one in .env.local is production, and the journeys sign in and place orders.
// Until that test project exists, `pnpm e2e` refuses to run unless
// E2E_TEST_DATABASE=yes says the settings point at a test project.
if (process.env.E2E_TEST_DATABASE !== "yes") {
  throw new Error(
    "E2E tests need a separate test Supabase project. Point the settings at it and set E2E_TEST_DATABASE=yes (see CLAUDE.md, Exceptions).",
  );
}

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
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});

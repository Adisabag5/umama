import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${path.join(root, "src")}/` },
      // Next.js swaps these markers for empty modules on the right side of the
      // server/browser line; tests run both sides, so both are empty here.
      { find: /^server-only$/, replacement: path.join(root, "node_modules/server-only/empty.js") },
      { find: /^client-only$/, replacement: path.join(root, "node_modules/client-only/index.js") },
    ],
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node", // component tests opt into jsdom with a comment
    setupFiles: ["src/testing/setup.ts"],
    // Fake settings only: tests never reach Supabase (src/testing/setup.ts
    // also blocks the network).
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "https://test-project.supabase.invalid",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
      SUPABASE_SECRET_KEY: "test-secret-key",
      NEXT_PUBLIC_WHATSAPP_NUMBER: "972500000000",
    },
  },
});

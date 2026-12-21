import { afterEach, describe, expect, it, vi } from "vitest";

async function loadEnv() {
  vi.resetModules();
  return import("./env");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("settings", () => {
  it("load without the secret key, so a build and the public menu don't need it", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    const { env } = await loadEnv();
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://test-project.supabase.invalid");
  });

  it("name a missing secret key when the admin client needs it, without its value", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    const { supabaseSecretKey } = await loadEnv();
    expect(() => supabaseSecretKey()).toThrow("Missing or invalid settings: SUPABASE_SECRET_KEY");
  });

  it("fail a server start without the secret key, but not a build", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    const { checkServerSettings } = await loadEnv();
    expect(() => checkServerSettings()).toThrow("SUPABASE_SECRET_KEY");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(() => checkServerSettings()).not.toThrow();
  });

  it("stop at load when a public setting is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await expect(loadEnv()).rejects.toThrow("NEXT_PUBLIC_SUPABASE_URL");
  });
});

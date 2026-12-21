import { vi } from "vitest";
import { dishPhotoName } from "@/core/dish-photo";
import { createFakeSupabase, type FakeSupabase, type FakeSupabaseOptions } from "./fake-supabase";

// One fake database per test, shared with the mocked server/supabase modules.
// Usage in a test file:
//   vi.mock("@/server/supabase/server", () => import("@/testing/fake-db").then((m) => m.serverModule()));
//   const db = fakeDb({ ...ADMIN });
let current: FakeSupabase | undefined;

export function fakeDb(options: FakeSupabaseOptions = {}): FakeSupabase {
  current = createFakeSupabase(options);
  return current;
}

function client() {
  if (!current) throw new Error("Call fakeDb() first.");
  return current.client;
}

// Stand-ins for the modules in server/supabase/.
export const serverModule = () => ({ serverSupabase: vi.fn(() => Promise.resolve(client())) });
export const adminModule = () => ({ adminSupabase: vi.fn(() => client()) });
export const publicModule = () => ({
  publicSupabase: vi.fn(() => client()),
  publicSupabaseConfig: vi.fn(() => ({
    url: "https://test-project.supabase.invalid",
    publishableKey: "test",
  })),
  ownDishPhotoName: vi.fn((url: string) =>
    dishPhotoName(url, "https://test-project.supabase.invalid"),
  ),
});

import { describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { signOut } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);

describe("signOut", () => {
  it("ends the session (the button then loads the sign-in page)", async () => {
    const db = fakeDb();
    await signOut();
    expect(db.auth.signOut).toHaveBeenCalled();
  });
});

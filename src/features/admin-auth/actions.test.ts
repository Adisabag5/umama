import { describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { RedirectError } from "@/testing/next-mocks";
import { signIn, signOut } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

function credentials(email: string, password: string) {
  const f = new FormData();
  f.set("email", email);
  f.set("password", password);
  return f;
}

describe("signIn", () => {
  it("needs both an email and a password", async () => {
    const db = fakeDb();
    expect(await signIn(null, credentials("  ", "secret"))).toEqual({
      ok: false,
      error: { code: "missing_credentials" },
    });
    expect(await signIn(null, credentials("adi@example.com", ""))).toEqual({
      ok: false,
      error: { code: "missing_credentials" },
    });
    expect(db.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("says when the email or password is wrong, and never sends the password back", async () => {
    fakeDb({ signInError: { message: "Invalid login credentials" } });
    const result = await signIn(null, credentials("adi@example.com", "wrong-password"));
    expect(result).toEqual({ ok: false, error: { code: "wrong_credentials" } });
    expect(JSON.stringify(result)).not.toContain("wrong-password");
  });

  it("signs in with the trimmed email and goes to the admin page", async () => {
    const db = fakeDb();
    await expect(signIn(null, credentials(" adi@example.com ", " pass "))).rejects.toEqual(
      new RedirectError("/admin"),
    );
    expect(db.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "adi@example.com",
      password: " pass ",
    });
  });
});

describe("signOut", () => {
  it("signs out and goes to the sign-in page", async () => {
    const db = fakeDb();
    await expect(signOut()).rejects.toEqual(new RedirectError("/admin/login"));
    expect(db.auth.signOut).toHaveBeenCalled();
  });
});

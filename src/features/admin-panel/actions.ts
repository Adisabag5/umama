"use server";

import { signOutAdmin } from "@/server/admin/auth";

// Ends the session. The button then loads the sign-in page from scratch, so
// nothing the browser kept in memory outlives it (use-sign-out.ts).
export async function signOut(): Promise<void> {
  await signOutAdmin();
}

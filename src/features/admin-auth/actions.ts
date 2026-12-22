"use server";

import { redirect } from "next/navigation";
import { fail, invalid, type ActionResult } from "@/core/action-result";
import {
  SIGN_IN_ERRORS,
  signInFields,
  signInSchema,
  type SignInError,
} from "@/core/schemas/admin-auth";
import { signInWithPassword, signOutAdmin } from "@/server/admin/auth";

export type SignInResult = ActionResult<null, SignInError> | null;

// Email + password sign-in. On success, straight to the admin page (which
// checks the account is an admin). The password is never sent back.
export async function signIn(_prev: SignInResult, form: FormData): Promise<SignInResult> {
  const parsed = signInSchema.safeParse(signInFields(form));
  if (!parsed.success) {
    const { error } = invalid(parsed.error, SIGN_IN_ERRORS, "missing_credentials");
    return fail(error.code);
  }
  const result = await signInWithPassword(parsed.data.email, parsed.data.password);
  if (!result.ok) return result;
  redirect("/admin");
}

// Ends the session. The button then loads the sign-in page from scratch, so
// nothing the browser kept in memory outlives it (sign-out-button.tsx).
export async function signOut(): Promise<void> {
  await signOutAdmin();
}

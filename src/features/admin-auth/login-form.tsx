"use client";

import { useActionState } from "react";
import { signInErrorText } from "@/i18n/admin-he";
import { signIn, type SignInResult } from "./actions";
import { inputClass } from "@/components/ui/admin-classes";

// `notAdmin`: the account that just signed in is not an admin.
export function LoginForm({ notAdmin }: { notAdmin: boolean }) {
  const [state, action, pending] = useActionState<SignInResult, FormData>(
    signIn,
    notAdmin ? { ok: false, error: { code: "not_admin" } } : null,
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        אימייל
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          dir="ltr"
          className={`${inputClass} text-start`}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        סיסמה
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          dir="ltr"
          className={`${inputClass} text-start`}
        />
      </label>
      {state && !state.ok && (
        <p
          role="alert"
          className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink"
        >
          {signInErrorText[state.error.code]}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-2xl bg-bar px-5 py-3 font-medium text-bar-ink disabled:opacity-70"
      >
        {pending ? "רגע…" : "כניסה"}
      </button>
    </form>
  );
}

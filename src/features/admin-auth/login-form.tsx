"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { signInErrorText } from "@/i18n/admin-he";
import { signIn, type SignInResult } from "./actions";
import { inputClass } from "@/components/ui/admin-classes";

// `notAdmin`: the account that just signed in is not an admin.
// Sign-in is open to anyone, so the server sends back only an error code —
// no field errors, no values (DA-11). The email is kept here in the browser;
// the password is never kept (React clears it after each attempt).
export function LoginForm({ notAdmin }: { notAdmin: boolean }) {
  const [state, action, pending] = useActionState<SignInResult, FormData>(
    signIn,
    notAdmin ? { ok: false, error: { code: "not_admin" } } : null,
  );
  const [email, setEmail] = useState("");
  const errorId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const code = state && !state.ok ? state.error.code : null;
  const fieldsInvalid = code === "missing_credentials" || code === "wrong_credentials";
  const invalid = fieldsInvalid
    ? { "aria-invalid": true as const, "aria-describedby": errorId }
    : {};

  useEffect(() => {
    // Focus the field to fix (a DOM effect outside React, RE-5).
    // Runs after each new result, not while typing.
    if (!fieldsInvalid) return;
    (emailRef.current?.value ? passwordRef : emailRef).current?.focus();
  }, [state, fieldsInvalid]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        אימייל
        <input
          ref={emailRef}
          name="email"
          type="email"
          required
          autoComplete="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${inputClass} text-start`}
          {...invalid}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        סיסמה
        <input
          ref={passwordRef}
          name="password"
          type="password"
          required
          autoComplete="current-password"
          dir="ltr"
          className={`${inputClass} text-start`}
          {...invalid}
        />
      </label>
      {code && (
        <p
          id={errorId}
          role="alert"
          className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink"
        >
          {signInErrorText[code]}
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

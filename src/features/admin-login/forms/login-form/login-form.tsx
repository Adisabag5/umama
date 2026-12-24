"use client";

import { TextField } from "@/components/ui/form/text-field";
import { useLoginForm } from "./use-login-form";

export function LoginForm({ notAdmin }: { notAdmin: boolean }) {
  const form = useLoginForm(notAdmin);

  return (
    <form {...form.formProps} className="flex flex-col gap-4">
      <TextField
        label="אימייל"
        type="email"
        required
        autoComplete="email"
        dir="ltr"
        size="small"
        {...form.email}
      />
      <TextField
        label="סיסמה"
        type="password"
        required
        autoComplete="current-password"
        dir="ltr"
        size="small"
        {...form.password}
      />
      {form.error && (
        <p
          id={form.errorId}
          role="alert"
          className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink"
        >
          {form.error}
        </p>
      )}
      <button
        type="submit"
        disabled={form.pending}
        className="rounded-2xl bg-bar px-5 py-3 font-medium text-bar-ink disabled:opacity-70"
      >
        {form.pending ? "רגע…" : "כניסה"}
      </button>
    </form>
  );
}

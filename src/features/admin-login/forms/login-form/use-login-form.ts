import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { useFormDraft } from "@/components/ui/form/use-form-draft";
import { signIn, type SignInResult } from "@/features/admin-login/actions";
import { adminNoticeText, signInErrorText } from "@/i18n/admin-he";

// Signing in. useActionState, not TanStack Query: that lives inside the panel,
// after sign-in (AdminQueryProvider).
//
// Sign-in is open to anyone, so the server sends back only an error code — no
// field errors (DA-11). The email is kept after a failed attempt, the password
// never is. `notAdmin`: the account that just signed in is not an admin.
export function useLoginForm(notAdmin: boolean) {
  const formRef = useRef<HTMLFormElement>(null);
  const errorId = useId();
  const { field } = useFormDraft({ email: "", password: "" });
  const password = field("password");

  const [result, action, pending] = useActionState(
    async (previous: SignInResult | "no_answer", form: FormData) => {
      try {
        return await signIn(previous === "no_answer" ? null : previous, form);
      } catch (error) {
        unstable_rethrow(error); // signed in: it opens the admin
        return "no_answer" as const;
      } finally {
        password.onChange("");
      }
    },
    notAdmin ? { ok: false, error: { code: "not_admin" } } : null,
  );

  const noAnswer = result === "no_answer";
  const code = !noAnswer && result && !result.ok ? result.error.code : null;
  const wrongFields = code === "missing_credentials" || code === "wrong_credentials";

  useEffect(() => {
    // Focus the field to fix (a DOM effect outside React, RE-5). Runs after
    // each new result, not while typing.
    if (!wrongFields) return;
    const [emailInput, passwordInput] = formRef.current?.querySelectorAll("input") ?? [];
    (emailInput?.value ? passwordInput : emailInput)?.focus();
  }, [result, wrongFields]);

  // Both fields point at the form's one message.
  const invalid = wrongFields ? { "aria-invalid": true as const, "aria-describedby": errorId } : {};

  return {
    formProps: { ref: formRef, action },
    email: { ...field("email"), ...invalid },
    password: { ...password, ...invalid },
    pending,
    errorId,
    error: noAnswer ? adminNoticeText.signInNoAnswer : code && signInErrorText[code],
  };
}

import { z } from "zod";
import { formText } from "./fields";

export const SIGN_IN_ERRORS = ["missing_credentials", "wrong_credentials", "not_admin"] as const;
export type SignInError = (typeof SIGN_IN_ERRORS)[number];

export const signInSchema = z.object({
  email: formText(320).pipe(z.string().min(1, "missing_credentials")),
  // Passwords are taken as typed (no trimming).
  password: z
    .unknown()
    .transform((v) => (typeof v === "string" ? v : ""))
    .pipe(z.string().min(1, "missing_credentials")),
});

export function signInFields(form: FormData) {
  return { email: form.get("email"), password: form.get("password") };
}

import type { z } from "zod";

// What every Server Action (and the server/ operation behind it) returns.
// Expected failures are returned with a code; the UI maps the code to text.
// Only unexpected failures throw.
// fieldErrors: error codes by the form's input name (UI-2, UI-13).
// values: what was typed, so a failed form shows it again (React resets a
// form after its action). Never passwords or secrets (see formValues).
export type ActionError<Code extends string = string> = {
  code: Code;
  fieldErrors?: Record<string, string[]>;
  values?: FormValues;
};

export type FormValues = Record<string, string | string[]>;

export type ActionResult<T, Code extends string = string> =
  { ok: true; data: T } | { ok: false; error: ActionError<Code> };

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function fail<Code extends string>(
  code: Code,
  fieldErrors?: Record<string, string[]>,
): { ok: false; error: ActionError<Code> } {
  return { ok: false, error: fieldErrors ? { code, fieldErrors } : { code } };
}

// A failed safeParse as a result. Schemas put an error code in each issue's
// message; the first issue decides the code (the checks run in the order
// the form shows them). Anything else becomes `fallback`.
// fieldErrors are keyed by the form's input names: `inputName` turns a
// schema path ("price_agorot", "dishes.2.portion_limit") into one. Issues
// on the whole form go under "_" and are shown as the form's own message.
export function invalid<Code extends string>(
  error: z.ZodError,
  codes: readonly Code[],
  fallback: Code,
  inputName: (path: string) => string = (path) => path,
): { ok: false; error: ActionError<Code> } {
  const first = error.issues[0]?.message;
  const code = codes.find((c) => c === first) ?? fallback;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    const field = path ? inputName(path) : "_";
    (fieldErrors[field] ??= []).push(issue.message);
  }
  return fail(code, fieldErrors);
}

// The text a form sent, to show again after a failed submit (UI-2). Files
// are dropped, and so is every name in `omit` — passwords and secrets are
// never echoed back.
export function formValues(form: FormData, omit: readonly string[] = []): FormValues {
  const values: FormValues = {};
  for (const name of new Set(form.keys())) {
    if (omit.includes(name)) continue;
    const texts = form.getAll(name).filter((v): v is string => typeof v === "string");
    if (texts.length === 1) values[name] = texts[0] ?? "";
    else if (texts.length > 1) values[name] = texts;
  }
  return values;
}

// A failed result that also carries what was typed.
export function keepValues<Code extends string>(
  result: { ok: false; error: ActionError<Code> },
  values: FormValues,
): { ok: false; error: ActionError<Code> } {
  return { ok: false, error: { ...result.error, values } };
}

// The same, with the code only: for public actions, so a caller learns
// nothing about the form's fields (e.g. which one is the bot trap).
export function invalidCode<Code extends string>(
  error: z.ZodError,
  codes: readonly Code[],
  fallback: Code,
): { ok: false; error: ActionError<Code> } {
  return fail(invalid(error, codes, fallback).error.code);
}

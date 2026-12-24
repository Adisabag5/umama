import { useEffect, useId, type RefObject } from "react";
import type { ActionResult } from "@/core/action-result";
import type { FieldErrorInfo } from "./field-error";

// The errors of a form whose save was refused (UI-2, UI-13).
//   const errors = useFormErrors(result, errorText, formRef);
// - of(name): that field's error, for the field's `error` prop;
// - general: the form's own message when no single field is to blame;
// - after a refused save, focus moves to the first invalid field.
export function useFormErrors<Code extends string>(
  result: ActionResult<unknown, Code> | null,
  text: Record<Code, string>,
  formRef: RefObject<HTMLFormElement | null>,
) {
  const prefix = useId();
  const failed = result && !result.ok ? result.error : null;
  const fieldErrors = failed?.fieldErrors ?? {};
  const hasFieldErrors = Object.keys(fieldErrors).some((name) => name !== "_");

  useEffect(() => {
    // Moving focus is a DOM effect outside React (RE-5).
    if (!hasFieldErrors) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result, hasFieldErrors, formRef]);

  function textOf(name: string): string | undefined {
    const code = fieldErrors[name]?.[0];
    if (!failed || code === undefined) return undefined;
    return text[code as Code] ?? text[failed.code];
  }

  return {
    of: (name: string): FieldErrorInfo => ({ id: `${prefix}-${name}-error`, text: textOf(name) }),
    general: failed && !hasFieldErrors ? text[failed.code] : undefined,
    hasFieldErrors,
  };
}

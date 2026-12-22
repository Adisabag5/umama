import { useEffect, useId, type RefObject } from "react";
import type { ActionResult } from "@/core/action-result";

// Field-level errors for a <form action> + useActionState form (UI-2, UI-13).
//   const formRef = useRef<HTMLFormElement>(null);
//   const f = useFormErrors(state, errorText, formRef);
//   <form ref={formRef}> … <input name="price" defaultValue={f.value("price", dish.price)} {...f.field("price")} />
//   <FieldError {...f.error("price")} />
// - field(name): aria-invalid and aria-describedby for that input;
// - error(name): the id and text of its error (dictionary text, never raw);
// - value(name, fallback): what was typed before a failed submit (React
//   resets the form after its action), else the saved value;
// - general: the form's own message when no single field is to blame;
// - after a failed submit, focus moves to the first invalid field.
export function useFormErrors<Code extends string>(
  state: ActionResult<unknown, Code> | null,
  text: Record<Code, string>,
  formRef: RefObject<HTMLFormElement | null>,
) {
  const prefix = useId();
  const failed = state && !state.ok ? state.error : null;
  const fieldErrors = failed?.fieldErrors ?? {};
  const fields = Object.keys(fieldErrors).filter((name) => name !== "_");

  useEffect(() => {
    // Moving focus is a DOM effect outside React (RE-5).
    if (fields.length === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state, fields.length, formRef]);

  const errorId = (name: string) => `${prefix}-${name}-error`;
  const textOf = (name: string): string | undefined => {
    const code = fieldErrors[name]?.[0];
    return code === undefined ? undefined : (text[code as Code] ?? text[failed!.code]);
  };

  return {
    field: (name: string) =>
      textOf(name) ? { "aria-invalid": true as const, "aria-describedby": errorId(name) } : {},
    error: (name: string) => ({ id: errorId(name), text: textOf(name) }),
    value: (name: string, fallback = ""): string => {
      const v = failed?.values?.[name];
      return typeof v === "string" ? v : fallback;
    },
    values: (name: string): string[] | undefined => {
      const v = failed?.values?.[name];
      return v === undefined ? undefined : typeof v === "string" ? [v] : v;
    },
    // True after a failed submit that sent back what was typed.
    kept: Boolean(failed?.values),
    general: failed && fields.length === 0 ? text[failed.code] : undefined,
    hasFieldErrors: fields.length > 0,
  };
}

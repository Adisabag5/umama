// The error of one form field. `text` is missing while the field is fine.
export type FieldErrorInfo = { id: string; text?: string };

// The error under a field; the field's aria-describedby points at its id.
export function FieldError({ id, text }: FieldErrorInfo) {
  if (!text) return null;
  return (
    <p id={id} className="text-xs text-accent-soft-ink">
      {text}
    </p>
  );
}

// Links an input to its error for screen readers (UI-13).
export function errorAttributes(error: FieldErrorInfo | undefined) {
  return error?.text ? { "aria-invalid": true as const, "aria-describedby": error.id } : {};
}

// The error under one form field; its id is what the field's
// aria-describedby points at (see use-form-errors.ts).
export function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="text-xs text-accent-soft-ink">
      {text}
    </p>
  );
}

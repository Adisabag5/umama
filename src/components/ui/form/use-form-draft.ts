import { useCallback, useState } from "react";
import type { FieldErrorInfo } from "./field-error";

// What a form element needs to show a value and report a change.
export type FieldProps = {
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: FieldErrorInfo;
};

// What the user typed, kept in the browser until it is saved. Fields nobody
// touched show `initial`, also when it changes; reset() forgets what was typed.
//   const { field } = useFormDraft({ name: "", notes: "" });
//   <TextField label="…" {...field("name")} />
export function useFormDraft<Draft extends Record<string, string>>(initial: Draft) {
  const [typed, setTyped] = useState<Partial<Record<string, string>>>({});
  const reset = useCallback(() => setTyped({}), []);

  return {
    draft: { ...initial, ...typed },
    field: (name: keyof Draft & string): FieldProps => ({
      name,
      value: typed[name] ?? initial[name] ?? "",
      onChange: (value) => setTyped((t) => ({ ...t, [name]: value })),
    }),
    reset,
  };
}

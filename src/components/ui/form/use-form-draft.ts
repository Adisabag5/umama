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
// touched show `initial`, also when it changes. saved(sent) forgets what was sent
// but keeps what was changed since; reset() forgets everything.
//   const { field } = useFormDraft({ name: "", notes: "" });
//   <TextField label="…" {...field("name")} />
export function useFormDraft<Draft extends Record<string, string>>(initial: Draft) {
  const [typed, setTyped] = useState<Partial<Record<string, string>>>({});
  const reset = useCallback(() => setTyped({}), []);
  const saved = useCallback(
    (sent: Draft) =>
      setTyped((t) => Object.fromEntries(Object.entries(t).filter(([k, v]) => v !== sent[k]))),
    [],
  );

  return {
    draft: { ...initial, ...typed },
    field: (name: keyof Draft & string): FieldProps => ({
      name,
      value: typed[name] ?? initial[name] ?? "",
      onChange: (value) => setTyped((t) => ({ ...t, [name]: value })),
    }),
    saved,
    reset,
  };
}

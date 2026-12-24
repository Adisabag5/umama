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
// touched show `initial`, also when it changes.
// - sending(draft): from now on every field keeps what is being sent, also the
//   untouched ones, so sending again after a failure sends the same thing;
// - saved(sent): forgets what was sent, but keeps what was changed since;
// - reset(): forgets everything;
// - dirty: something here differs from `initial`.
//   const { field } = useFormDraft({ name: "", notes: "" });
//   <TextField label="…" {...field("name")} />
export function useFormDraft<Draft extends Record<string, string>>(initial: Draft) {
  const [kept, setKept] = useState<Partial<Record<string, string>>>({});
  const reset = useCallback(() => setKept({}), []);
  const sending = useCallback((draft: Draft) => setKept((k) => ({ ...draft, ...k })), []);
  const saved = useCallback(
    (sent: Draft) =>
      setKept((k) =>
        Object.fromEntries(Object.entries(k).filter(([name, value]) => value !== sent[name])),
      ),
    [],
  );

  return {
    draft: { ...initial, ...kept },
    dirty: Object.keys(initial).some((name) => (kept[name] ?? initial[name]) !== initial[name]),
    field: (name: keyof Draft & string): FieldProps => ({
      name,
      value: kept[name] ?? initial[name] ?? "",
      onChange: (value) => setKept((k) => ({ ...k, [name]: value })),
    }),
    sending,
    saved,
    reset,
  };
}

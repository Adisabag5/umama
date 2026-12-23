import { useState } from "react";

// What a form element needs to show a value and report a change.
export type FieldProps = {
  name: string;
  value: string;
  onChange: (value: string) => void;
};

// What the user typed, kept in the browser. React resets a form's own fields
// after its action, so a failed send would otherwise empty them.
//   const { field } = useFormDraft({ name: "", notes: "" });
//   <TextField label="…" {...field("name")} />
export function useFormDraft<Draft extends Record<string, string>>(initial: Draft) {
  const [draft, setDraft] = useState(initial);

  return {
    draft,
    field: (name: keyof Draft & string): FieldProps => ({
      name,
      value: draft[name] ?? "",
      onChange: (value) => setDraft((d) => ({ ...d, [name]: value })),
    }),
  };
}

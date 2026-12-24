import type { FieldProps } from "./use-form-draft";

// What a ticked checkbox sends and holds in the draft; "" is unticked.
export const TICKED = "on";

// A checkbox with its label beside it.
export function CheckboxField({ label, name, value, onChange }: FieldProps & { label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        checked={value === TICKED}
        onChange={(e) => onChange(e.target.checked ? TICKED : "")}
        className="size-4 accent-accent"
      />
      {label}
    </label>
  );
}

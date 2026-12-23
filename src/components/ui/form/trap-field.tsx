import type { FieldProps } from "./use-form-draft";

// Trap field: hidden from people, filled by bots. The server refuses a form
// that has it filled.
export function TrapField({ name, value, onChange }: FieldProps) {
  return (
    <input
      type="text"
      name={name}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="absolute -start-[9999px] h-0 w-0 opacity-0"
    />
  );
}

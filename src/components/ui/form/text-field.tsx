import { fieldClass } from "./field-class";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & { label: string } & Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    keyof FieldProps | "className"
  >;

// A labelled one-line text field.
export function TextField({ label, onChange, ...input }: Props) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      {label}
      <input
        {...input}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldClass} text-start`}
      />
    </label>
  );
}

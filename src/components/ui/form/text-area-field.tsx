import { fieldClass } from "./field-class";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & { label: string } & Omit<
    React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    keyof FieldProps | "className"
  >;

// A labelled multi-line text field.
export function TextAreaField({ label, onChange, ...textarea }: Props) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      {label}
      <textarea
        {...textarea}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldClass} resize-none`}
      />
    </label>
  );
}

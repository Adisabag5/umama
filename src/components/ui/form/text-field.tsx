import { fieldClass, type FieldSize } from "./field-class";
import { errorAttributes, FieldError } from "./field-error";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & {
  label: string;
  size?: FieldSize;
  // The direction of the label and the field together; `dir` is the input's only.
  fieldDir?: "ltr" | "rtl";
} & Omit<React.ComponentProps<"input">, keyof FieldProps | "className" | "size">;

// A labelled one-line text field, with its error.
export function TextField({ label, size = "large", fieldDir, error, onChange, ...input }: Props) {
  return (
    <div className="flex flex-col gap-1.5 text-sm" dir={fieldDir}>
      <label className="flex flex-col gap-1.5">
        {label}
        <input
          {...errorAttributes(error)}
          {...input}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass(size)} text-start`}
        />
      </label>
      {error && <FieldError {...error} />}
    </div>
  );
}

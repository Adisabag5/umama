import { fieldClass, type FieldSize } from "./field-class";
import { errorAttributes, FieldError } from "./field-error";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & {
  label: string;
  size?: FieldSize;
  // The direction of the label and the field together; `dir` is the text's only.
  fieldDir?: "ltr" | "rtl";
  align?: "start" | "end";
  resizable?: boolean;
} & Omit<React.ComponentProps<"textarea">, keyof FieldProps | "className">;

// A labelled multi-line text field, with its error.
export function TextAreaField({
  label,
  size = "large",
  fieldDir,
  align = "start",
  resizable = false,
  error,
  onChange,
  ...textarea
}: Props) {
  const look = `${align === "end" ? "text-end" : "text-start"} ${resizable ? "" : "resize-none"}`;

  return (
    <div className="flex flex-col gap-1.5 text-sm" dir={fieldDir}>
      <label className="flex flex-col gap-1.5">
        {label}
        <textarea
          {...errorAttributes(error)}
          {...textarea}
          onChange={(e) => onChange(e.target.value)}
          className={`${fieldClass(size)} ${look}`}
        />
      </label>
      {error && <FieldError {...error} />}
    </div>
  );
}

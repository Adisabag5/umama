import { fieldClass, type FieldSize } from "./field-class";
import { errorAttributes, FieldError } from "./field-error";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & {
  label: string;
  options: readonly { value: string; label: string }[];
  size?: FieldSize;
};

// A labelled list to choose one option from, with its error.
export function SelectField({
  label,
  options,
  size = "large",
  name,
  value,
  error,
  onChange,
}: Props) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label className="flex flex-col gap-1.5">
        {label}
        <select
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={fieldClass(size)}
          {...errorAttributes(error)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {error && <FieldError {...error} />}
    </div>
  );
}

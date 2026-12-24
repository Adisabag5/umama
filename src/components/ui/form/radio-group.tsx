import type { FieldSize } from "./field-class";
import { FieldError } from "./field-error";
import { RadioOption } from "./radio-option";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & {
  label: string;
  options: readonly { value: string; label: string }[];
  size?: FieldSize;
  // The options' own direction, e.g. times on a right-to-left page.
  optionDir?: "ltr" | "rtl";
};

// A titled set of choices; one can be chosen.
export function RadioGroup({
  label,
  options,
  size = "large",
  optionDir,
  name,
  value,
  error,
  onChange,
}: Props) {
  return (
    <fieldset className="flex flex-col gap-1.5 text-sm">
      <legend className="mb-1.5">{label}</legend>
      {error && <FieldError {...error} />}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <RadioOption
            key={option.value}
            name={name}
            value={option.value}
            label={option.label}
            checked={option.value === value}
            size={size}
            dir={optionDir}
            onChoose={() => onChange(option.value)}
          />
        ))}
      </div>
    </fieldset>
  );
}

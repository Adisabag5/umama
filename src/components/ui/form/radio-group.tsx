import { RadioOption } from "./radio-option";
import type { FieldProps } from "./use-form-draft";

type Props = FieldProps & {
  label: string;
  options: readonly string[];
  // The options' own direction, e.g. times on a right-to-left page.
  optionDir?: "ltr" | "rtl";
};

// A titled set of choices; one can be chosen.
export function RadioGroup({ label, name, value, options, optionDir, onChange }: Props) {
  return (
    <fieldset className="flex flex-col gap-1.5 text-sm">
      <legend className="mb-1.5">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <RadioOption
            key={option}
            name={name}
            value={option}
            checked={option === value}
            dir={optionDir}
            onChoose={() => onChange(option)}
          />
        ))}
      </div>
    </fieldset>
  );
}

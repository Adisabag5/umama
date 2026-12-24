import { fieldClass } from "@/components/ui/form/field-class";
import { errorAttributes } from "@/components/ui/form/field-error";
import type { FieldProps } from "@/components/ui/form/use-form-draft";

type Props = FieldProps & {
  label: string;
  ariaLabel?: string;
  placeholder: string;
  inputMode: "decimal" | "numeric";
  width: "w-16" | "w-20";
  disabled: boolean;
};

// A number inside a dish's row. The row shows its error, below both numbers.
export function SmallNumberField({ label, ariaLabel, width, error, onChange, ...input }: Props) {
  return (
    <label className="flex items-center gap-1 text-xs text-ink-muted">
      {label}
      <input
        {...input}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        className={`${fieldClass("small")} ${width} py-1 text-sm`}
        {...errorAttributes(error)}
      />
    </label>
  );
}

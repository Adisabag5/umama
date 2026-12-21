import { FieldError } from "@/components/ui/field-error";
import { inputClass } from "@/components/ui/admin-classes";

// A labelled one-line text field of the dish form, with its error (U-08).
export function TextField({
  label,
  name,
  value,
  dir,
  error,
  ...rest
}: {
  label: string;
  name: string;
  value?: string;
  dir?: "ltr";
  error?: { id: string; text?: string };
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5 text-sm" dir={dir}>
      <label className="flex flex-col gap-1.5">
        {label}
        <input name={name} defaultValue={value ?? ""} className={inputClass} {...rest} />
      </label>
      {error && <FieldError {...error} />}
    </div>
  );
}

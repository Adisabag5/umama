import { inputClass } from "@/components/ui/admin-classes";

// A labelled one-line text field of the dish form.
export function TextField({
  label,
  name,
  value,
  dir,
  ...rest
}: {
  label: string;
  name: string;
  value?: string;
  dir?: "ltr";
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-sm" dir={dir}>
      {label}
      <input name={name} defaultValue={value ?? ""} className={inputClass} {...rest} />
    </label>
  );
}

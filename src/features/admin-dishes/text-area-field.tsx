import { inputClass } from "@/components/ui/admin-classes";

// A labelled multi-line text field of the dish form.
export function TextAreaField({
  label,
  name,
  value,
  dir,
}: {
  label: string;
  name: string;
  value?: string;
  dir?: "ltr";
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm" dir={dir}>
      {label}
      <textarea name={name} defaultValue={value ?? ""} rows={4} className={inputClass} />
    </label>
  );
}

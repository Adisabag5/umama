import { fieldClass } from "@/components/ui/form/field-class";

type Props = { name: string; "aria-invalid"?: true; "aria-describedby"?: string };

// Not a TextField: a value held by React is also written into the page's HTML.
export function PasswordField(props: Props) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      סיסמה
      <input
        type="password"
        required
        autoComplete="current-password"
        dir="ltr"
        className={`${fieldClass("small")} text-start`}
        {...props}
      />
    </label>
  );
}

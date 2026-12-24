import { useEffect, useRef } from "react";
import type { FieldSize } from "./field-class";

type Props = {
  name: string;
  value: string;
  label: string;
  checked: boolean;
  size: FieldSize;
  dir?: "ltr" | "rtl";
  onChoose: () => void;
};

const look: Record<FieldSize, string> = {
  large: "rounded-full bg-surface px-4",
  small: "rounded-xl px-3",
};

// One choice of a RadioGroup, drawn as a pill.
export function RadioOption({ name, value, label, checked, size, dir, onChoose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  // React resets a form after its action, which puts each radio back to its
  // `checked` attribute. React sets that attribute only once, so without this
  // the choice would be lost after a failed send (text fields are kept).
  useEffect(() => {
    if (inputRef.current) inputRef.current.defaultChecked = checked;
  }, [checked]);

  return (
    <label
      className={`cursor-pointer border border-line py-1.5 has-checked:border-accent has-checked:bg-accent has-checked:text-accent-ink ${look[size]}`}
    >
      <input
        ref={inputRef}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChoose}
        className="sr-only"
      />
      <span dir={dir}>{label}</span>
    </label>
  );
}

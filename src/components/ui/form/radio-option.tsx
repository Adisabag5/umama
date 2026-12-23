import { useEffect, useRef } from "react";

type Props = {
  name: string;
  value: string;
  checked: boolean;
  dir?: "ltr" | "rtl";
  onChoose: () => void;
};

// One choice of a RadioGroup, drawn as a pill.
export function RadioOption({ name, value, checked, dir, onChoose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  // React resets a form after its action, which puts each radio back to its
  // `checked` attribute. React sets that attribute only once, so without this
  // the choice would be lost after a failed send (text fields are kept).
  useEffect(() => {
    if (inputRef.current) inputRef.current.defaultChecked = checked;
  }, [checked]);

  return (
    <label className="cursor-pointer rounded-full border border-line bg-surface px-4 py-1.5 has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-accent-ink">
      <input
        ref={inputRef}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChoose}
        className="sr-only"
      />
      <span dir={dir}>{value}</span>
    </label>
  );
}

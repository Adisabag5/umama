type Props = {
  name: string;
  value: string;
  checked: boolean;
  dir?: "ltr" | "rtl";
  onChoose: () => void;
};

// One choice of a RadioGroup, drawn as a pill.
export function RadioOption({ name, value, checked, dir, onChoose }: Props) {
  return (
    <label className="cursor-pointer rounded-full border border-line bg-surface px-4 py-1.5 has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-accent-ink">
      <input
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

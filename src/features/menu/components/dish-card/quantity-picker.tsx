type Props = {
  dishName: string;
  quantity: number;
  max: number;
  labels: { add: string; increase: string; decrease: string };
  onChange: (quantity: number) => void;
};

// Picks how many portions: "Add" while there are none, then − n +.
export function QuantityPicker({ dishName, quantity, max, labels, onChange }: Props) {
  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={() => onChange(1)}
        className="rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink"
      >
        {labels.add}
      </button>
    );
  }

  return (
    <div className="flex items-center overflow-hidden rounded-lg bg-accent text-accent-ink">
      <button
        type="button"
        aria-label={`${labels.decrease}: ${dishName}`}
        onClick={() => onChange(quantity - 1)}
        className="px-3 py-1.5 text-sm font-medium"
      >
        −
      </button>
      <span aria-live="polite" className="min-w-6 text-center text-sm font-bold">
        {quantity}
      </span>
      <button
        type="button"
        aria-label={`${labels.increase}: ${dishName}`}
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= max}
        className="px-3 py-1.5 text-sm font-medium disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}

import { lineTotal, type CartLine } from "@/core/cart";
import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";

type Props = {
  lines: readonly CartLine[];
  total: number; // agorot
  totalLabel: string;
  lang: Locale;
};

// The ordered dishes with their prices and the total.
export function OrderSummary({ lines, total, totalLabel, lang }: Props) {
  return (
    <ul className="rounded-2xl border border-line bg-surface p-4 text-sm">
      {lines.map((line) => (
        <li key={line.dishId} className="flex justify-between gap-3 py-1">
          <span>
            {line.quantity} × {line.name}
          </span>
          <span>{formatPrice(lineTotal(line), lang)}</span>
        </li>
      ))}
      <li className="mt-2 flex justify-between border-t border-line pt-2 font-bold">
        <span>{totalLabel}</span>
        <span>{formatPrice(total, lang)}</span>
      </li>
    </ul>
  );
}

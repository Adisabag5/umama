import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";

type Props = {
  label: string;
  count: number;
  total: number; // agorot
  lang: Locale;
  onOpen: () => void;
};

// The bar over the menu that opens the order.
export function OrderBar({ label, count, total, lang, onOpen }: Props) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3">
      <button
        type="button"
        onClick={onOpen}
        className="pointer-events-auto flex w-full items-center justify-between rounded-2xl bg-bar px-5 py-3.5 text-bar-ink shadow-lg"
      >
        <span>
          {label} ({count})
        </span>
        <span className="font-bold">{formatPrice(total, lang)}</span>
      </button>
    </div>
  );
}

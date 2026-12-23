import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";
import type { PlacedOrder } from "@/core/schemas/place-order";
import type { Dictionary } from "@/i18n/dictionaries";

type Props = {
  placed: PlacedOrder;
  lang: Locale;
  t: Dictionary["order"];
  onClose: () => void;
};

// "Order received", with the button that sends it on WhatsApp.
export function OrderConfirmation({ placed, lang, t, onClose }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-medium">{t.successTitle}</p>
      <p className="text-ink-muted">
        {t.successNumber.replace("{number}", String(placed.number))} ·{" "}
        {formatPrice(placed.totalAgorot, lang)}
      </p>
      {placed.changed && (
        <p className="max-w-xs rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink">
          {t.savedEarlier}
        </p>
      )}
      {placed.whatsappUrl ? (
        <>
          <p className="max-w-xs text-sm">{t.successBody}</p>
          <a
            href={placed.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 w-full rounded-2xl bg-accent px-5 py-3.5 text-center font-medium text-accent-ink"
          >
            {t.sendWhatsApp}
          </a>
        </>
      ) : (
        <p className="max-w-xs text-sm">{t.noWhatsApp}</p>
      )}
      <button type="button" onClick={onClose} className="mt-2 text-sm text-ink-muted underline">
        {t.back}
      </button>
    </div>
  );
}

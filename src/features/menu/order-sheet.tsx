"use client";

import { useActionState, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";
import { submittedCart } from "@/core/schemas/place-order";
import { placeOrder, type PlaceOrderResult } from "./actions";
import { Sheet } from "./sheet";

export type CartLine = {
  dishId: string;
  name: string;
  quantity: number;
  priceAgorot: number;
};

type Props = {
  lang: Locale;
  requestId: string; // the same for every retry of this order
  menuId: string;
  pickupSlots: string[];
  lines: CartLine[];
  t: Dictionary["order"];
  onClose: () => void;
  // The order is saved: `sent` is the cart it was placed with (dish → quantity).
  onPlaced: (sent: Record<string, number>) => void;
};

const field =
  "w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-base placeholder:text-ink-muted/70 focus:border-accent focus:outline-none";

// The order form over the whole screen, then the confirmation with the
// WhatsApp button. A <form action> with useActionState (U-12): while it sends,
// it can't be sent again or closed, so the answer always lands here.
export function OrderSheet({
  lang,
  requestId,
  menuId,
  pickupSlots,
  lines,
  t,
  onClose,
  onPlaced,
}: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupSlot, setPickupSlot] = useState(pickupSlots.length === 1 ? pickupSlots[0] : "");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // trap field, see actions.ts
  const [result, action, pending] = useActionState(
    async (previous: PlaceOrderResult | null, form: FormData): Promise<PlaceOrderResult> => {
      if (!form.get("pickupSlot")) return { ok: false, error: { code: "bad_pickup_slot" } };
      let r: PlaceOrderResult;
      try {
        r = await placeOrder(previous, form);
      } catch {
        // No answer: the order may be saved or not. Trying again is safe, the
        // same requestId is never saved twice.
        return { ok: false, error: { code: "connection_failed" } };
      }
      if (r.ok) onPlaced(submittedCart(form));
      return r;
    },
    null,
  );

  const total = lines.reduce((sum, l) => sum + l.quantity * l.priceAgorot, 0);

  if (result?.ok) {
    return (
      <Sheet>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-2xl font-medium">{t.successTitle}</p>
          <p className="text-ink-muted">
            {t.successNumber.replace("{number}", String(result.data.number))} ·{" "}
            {formatPrice(result.data.totalAgorot, lang)}
          </p>
          {result.data.changed && (
            <p className="max-w-xs rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink">
              {t.savedEarlier}
            </p>
          )}
          {result.data.whatsappUrl ? (
            <>
              <p className="max-w-xs text-sm">{t.successBody}</p>
              <a
                href={result.data.whatsappUrl}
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
      </Sheet>
    );
  }

  return (
    <Sheet>
      <div className="flex shrink-0 items-center justify-between">
        <h2 className="text-xl font-medium">{t.title}</h2>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className="rounded-lg px-2 py-1 text-sm text-ink-muted hover:bg-surface-soft disabled:opacity-50"
        >
          {t.back}
        </button>
      </div>

      <form
        action={action}
        onSubmit={(e) => {
          // Enter in a field submits too: never twice at once.
          if (pending) e.preventDefault();
        }}
        className="no-scrollbar mt-4 flex flex-1 flex-col gap-4 overflow-y-auto pb-4"
      >
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="requestId" value={requestId} />
        <input type="hidden" name="menuId" value={menuId} />
        {lines.map((l) => (
          <span key={l.dishId} hidden>
            <input type="hidden" name="dish" value={l.dishId} />
            <input type="hidden" name="quantity" value={l.quantity} />
          </span>
        ))}
        <ul className="rounded-2xl border border-line bg-surface p-4 text-sm">
          {lines.map((l) => (
            <li key={l.dishId} className="flex justify-between gap-3 py-1">
              <span>
                {l.quantity} × {l.name}
              </span>
              <span>{formatPrice(l.quantity * l.priceAgorot, lang)}</span>
            </li>
          ))}
          <li className="mt-2 flex justify-between border-t border-line pt-2 font-bold">
            <span>{t.total}</span>
            <span>{formatPrice(total, lang)}</span>
          </li>
        </ul>

        <label className="flex flex-col gap-1.5 text-sm">
          {t.name}
          <input
            name="name"
            required
            minLength={2}
            maxLength={60}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.namePlaceholder}
            className={field}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          {t.phone}
          <input
            name="phone"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.phonePlaceholder}
            className={`${field} text-start`}
          />
        </label>

        <fieldset className="flex flex-col gap-1.5 text-sm">
          <legend className="mb-1.5">{t.pickup}</legend>
          <div className="flex flex-wrap gap-2">
            {pickupSlots.map((slot) => (
              <label
                key={slot}
                className="cursor-pointer rounded-full border border-line bg-surface px-4 py-1.5 has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-accent-ink"
              >
                <input
                  type="radio"
                  name="pickupSlot"
                  value={slot}
                  checked={pickupSlot === slot}
                  onChange={() => setPickupSlot(slot)}
                  className="sr-only"
                />
                <span dir="ltr">{slot}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5 text-sm">
          {t.notes}
          <textarea
            name="notes"
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.notesPlaceholder}
            className={`${field} resize-none`}
          />
        </label>

        {/* Trap field: hidden from people, filled by bots. */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="absolute -start-[9999px] h-0 w-0 opacity-0"
        />

        {result && !result.ok && (
          <p
            role="alert"
            className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink"
          >
            {t.errors[result.error.code]}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-auto rounded-2xl bg-bar px-5 py-3.5 font-medium text-bar-ink disabled:opacity-70"
        >
          {pending ? t.sending : `${t.submit} · ${formatPrice(total, lang)}`}
        </button>
      </form>
    </Sheet>
  );
}

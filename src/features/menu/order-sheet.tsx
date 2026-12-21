"use client";

import { useState, useTransition } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatPrice } from "@/core/format";
import { placeOrder, type PlaceOrderResult } from "./actions";

export type CartLine = {
  dishId: string;
  name: string;
  quantity: number;
  priceAgorot: number;
};

type Props = {
  lang: string;
  menuId: string;
  pickupSlots: string[];
  lines: CartLine[];
  t: Dictionary["order"];
  onClose: () => void;
  onPlaced: () => void; // the order is saved: empty the cart
};

const field =
  "w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-base placeholder:text-ink-muted/70 focus:border-accent focus:outline-none";

// The order form over the whole screen, then the confirmation with the
// WhatsApp button.
export function OrderSheet({
  lang,
  menuId,
  pickupSlots,
  lines,
  t,
  onClose,
  onPlaced,
}: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupSlot, setPickupSlot] = useState(
    pickupSlots.length === 1 ? pickupSlots[0] : "",
  );
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // trap field, see actions.ts
  const [result, setResult] = useState<PlaceOrderResult | null>(null);
  const [pending, startTransition] = useTransition();

  const total = lines.reduce((sum, l) => sum + l.quantity * l.priceAgorot, 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!pickupSlot) {
      setResult({ ok: false, error: "bad_pickup_slot" });
      return;
    }
    startTransition(async () => {
      const r = await placeOrder({
        lang,
        menuId,
        name,
        phone,
        pickupSlot,
        notes,
        website,
        items: lines.map((l) => ({ dishId: l.dishId, quantity: l.quantity })),
      });
      setResult(r);
      if (r.ok) onPlaced();
    });
  }

  if (result?.ok) {
    return (
      <Sheet>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-2xl font-medium">{t.successTitle}</p>
          <p className="text-ink-muted">
            {t.successNumber.replace("{number}", String(result.number))} ·{" "}
            {formatPrice(result.totalAgorot)}
          </p>
          {result.whatsappUrl ? (
            <>
              <p className="max-w-xs text-sm">{t.successBody}</p>
              <a
                href={result.whatsappUrl}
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
          <button
            type="button"
            onClick={onClose}
            className="mt-2 text-sm text-ink-muted underline"
          >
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
          className="rounded-lg px-2 py-1 text-sm text-ink-muted hover:bg-surface-soft"
        >
          {t.back}
        </button>
      </div>

      <form
        onSubmit={submit}
        className="no-scrollbar mt-4 flex flex-1 flex-col gap-4 overflow-y-auto pb-4"
      >
        <ul className="rounded-2xl border border-line bg-surface p-4 text-sm">
          {lines.map((l) => (
            <li key={l.dishId} className="flex justify-between gap-3 py-1">
              <span>
                {l.quantity} × {l.name}
              </span>
              <span>{formatPrice(l.quantity * l.priceAgorot)}</span>
            </li>
          ))}
          <li className="mt-2 flex justify-between border-t border-line pt-2 font-bold">
            <span>{t.total}</span>
            <span>{formatPrice(total)}</span>
          </li>
        </ul>

        <label className="flex flex-col gap-1.5 text-sm">
          {t.name}
          <input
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
                  name="pickup"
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
          <p role="alert" className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink">
            {t.errors[result.error]}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-auto rounded-2xl bg-bar px-5 py-3.5 font-medium text-bar-ink disabled:opacity-70"
        >
          {pending ? t.sending : `${t.submit} · ${formatPrice(total)}`}
        </button>
      </form>
    </Sheet>
  );
}

function Sheet({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 bg-page">
      <div className="mx-auto flex h-dvh w-full max-w-md flex-col px-5 pt-4">
        {children}
      </div>
    </div>
  );
}

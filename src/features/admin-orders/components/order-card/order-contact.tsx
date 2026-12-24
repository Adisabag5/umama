import { formatIsraeliMobile } from "@/core/phone";

// Call or message the client, and when they pick up.
export function OrderContact({ phone, pickupSlot }: { phone: string; pickupSlot: string }) {
  return (
    <p className="mt-0.5 flex flex-wrap gap-3 text-sm text-ink-muted">
      <a href={`tel:${phone}`} dir="ltr" className="underline">
        {formatIsraeliMobile(phone)}
      </a>
      <a
        href={`https://wa.me/${phone.slice(1)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="underline"
      >
        וואטסאפ
      </a>
      <span dir="ltr">איסוף {pickupSlot}</span>
    </p>
  );
}

import { formatFriday, formatPrice } from "./format";
import type { Locale } from "./locale";
import { formatIsraeliMobile } from "./phone";

// An order as place_order() (supabase/migrations/0002) returns it.
export type SavedOrder = {
  number: number;
  total_agorot: number;
  items: {
    name_he: string;
    name_en: string;
    quantity: number;
    unit_price_agorot: number;
  }[];
};

// The message's words, from the dictionaries (`whatsapp` in he.json / en.json).
export type WhatsAppTexts = {
  newOrder: string; // with {number}
  name: string;
  phone: string;
  pickup: string;
  friday: string;
  total: string;
  notes: string;
};

export type OrderContact = {
  name: string;
  phone: string; // +972501234567
  pickupSlot: string;
  notes: string;
};

// The text that arrives in Adi's WhatsApp, in the client's language.
export function orderMessage(
  lang: Locale,
  t: WhatsAppTexts,
  order: SavedOrder,
  who: OrderContact,
  friday: string | null,
): string {
  const day = friday ? ` ${formatFriday(friday, lang)}` : "";
  const lines = order.items.map(
    (i) =>
      `• ${i.quantity} × ${lang === "he" ? i.name_he : i.name_en} — ${formatPrice(i.quantity * i.unit_price_agorot, lang)}`,
  );
  return [
    t.newOrder.replace("{number}", String(order.number)),
    "",
    `${t.name}: ${who.name}`,
    `${t.phone}: ${formatIsraeliMobile(who.phone)}`,
    `${t.pickup}: ${t.friday}${day}, ${who.pickupSlot}`,
    "",
    ...lines,
    "",
    `${t.total}: ${formatPrice(order.total_agorot, lang)}`,
    ...(who.notes ? ["", `${t.notes}: ${who.notes}`] : []),
  ].join("\n");
}

// A wa.me link that opens WhatsApp to Adi's number with the message typed.
// Null when Adi's number isn't set up.
export function whatsappLink(number: string | null, message: string): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

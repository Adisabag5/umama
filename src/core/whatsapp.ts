import { formatPrice } from "./format";
import type { Locale } from "./locale";

// An order as place_order() (supabase/migrations/0005) returns it.
export type SavedOrder = {
  number: number;
  total_agorot: number;
  changed: boolean; // see PlacedOrder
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
};

// The text that arrives in Adi's WhatsApp, in the client's language: the order
// number and the dishes only. It travels in a URL (browser history, link
// previews), so no name, phone, notes or pickup time: those are in the admin,
// under this number (U-11, decided by Adi 2026-12-21).
export function orderMessage(lang: Locale, t: WhatsAppTexts, order: SavedOrder): string {
  const lines = order.items.map(
    (i) =>
      `• ${i.quantity} × ${lang === "he" ? i.name_he : i.name_en} — ${formatPrice(i.quantity * i.unit_price_agorot, lang)}`,
  );
  return [t.newOrder.replace("{number}", String(order.number)), "", ...lines].join("\n");
}

// A wa.me link that opens WhatsApp to Adi's number with the message typed.
// Null when Adi's number isn't set up.
export function whatsappLink(number: string | null, message: string): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

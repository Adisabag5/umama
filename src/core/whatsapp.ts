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

export type OrderContact = {
  name: string;
  phone: string; // +972501234567
  pickupSlot: string;
  notes: string;
};

// The text that arrives in Adi's WhatsApp, in the client's language.
export function orderMessage(
  lang: Locale,
  order: SavedOrder,
  who: OrderContact,
  friday: string | null,
): string {
  const he = lang === "he";
  const day = friday ? ` ${formatFriday(friday, lang)}` : "";
  const lines = order.items.map(
    (i) =>
      `• ${i.quantity} × ${he ? i.name_he : i.name_en} — ${formatPrice(i.quantity * i.unit_price_agorot)}`,
  );
  return [
    he ? `שלום Umama! הזמנה חדשה #${order.number}` : `Hi Umama! New order #${order.number}`,
    "",
    `${he ? "שם" : "Name"}: ${who.name}`,
    `${he ? "טלפון" : "Phone"}: ${formatIsraeliMobile(who.phone)}`,
    `${he ? "איסוף" : "Pickup"}: ${he ? "שישי" : "Friday"}${day}, ${who.pickupSlot}`,
    "",
    ...lines,
    "",
    `${he ? "סה״כ" : "Total"}: ${formatPrice(order.total_agorot)}`,
    ...(who.notes ? ["", `${he ? "הערות" : "Notes"}: ${who.notes}`] : []),
  ].join("\n");
}

// A wa.me link that opens WhatsApp to Adi's number with the message typed.
// Null when Adi's number isn't set up.
export function whatsappLink(number: string | null, message: string): string | null {
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

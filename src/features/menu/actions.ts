"use server";

import { revalidateTag } from "next/cache";
import { hasLocale, type Locale } from "@/core/locale";
import { formatFriday, formatPrice } from "@/core/format";
import { formatIsraeliMobile, normalizeIsraeliMobile } from "@/core/phone";
import { env } from "@/server/env";
import { adminSupabase } from "@/server/supabase/admin";

// What the order form sends. Anyone can POST to a server action, so every
// field is checked here, and prices are never taken from the browser.
export type PlaceOrderInput = {
  lang: string;
  menuId: string;
  name: string;
  phone: string;
  pickupSlot: string;
  notes: string;
  items: { dishId: string; quantity: number }[];
  website: string; // a hidden trap field: people leave it empty, bots fill it
};

export type PlaceOrderError =
  | "invalid_name"
  | "invalid_phone"
  | "invalid_order"
  | "menu_closed"
  | "bad_pickup_slot"
  | "sold_out"
  | "too_many_orders"
  | "server_error";

export type PlaceOrderResult =
  | {
      ok: true;
      number: number;
      totalAgorot: number;
      whatsappUrl: string | null; // null when Adi's number isn't set up
    }
  | { ok: false; error: PlaceOrderError };

type SavedOrder = {
  number: number;
  total_agorot: number;
  items: {
    name_he: string;
    name_en: string;
    quantity: number;
    unit_price_agorot: number;
  }[];
};

// Error codes raised by place_order() in supabase/migrations/0002.
const DB_ERRORS: Record<string, PlaceOrderError> = {
  menu_closed: "menu_closed",
  bad_pickup_slot: "bad_pickup_slot",
  sold_out: "sold_out",
  too_many_orders: "too_many_orders",
  empty_order: "invalid_order",
  bad_quantity: "invalid_order",
  unknown_dish: "invalid_order",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_LINES = 30;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  // A bot filled the trap field: answer like a normal failure, save nothing.
  if (text(input?.website)) return { ok: false, error: "invalid_order" };

  const lang: Locale = hasLocale(text(input.lang)) ? (text(input.lang) as Locale) : "he";
  const name = text(input.name);
  if (name.length < 2 || name.length > 60) return { ok: false, error: "invalid_name" };

  const phone = normalizeIsraeliMobile(text(input.phone));
  if (!phone) return { ok: false, error: "invalid_phone" };

  const notes = text(input.notes).slice(0, 500);
  const pickupSlot = text(input.pickupSlot);
  const menuId = text(input.menuId);
  const items = Array.isArray(input.items) ? input.items : [];
  if (
    !UUID.test(menuId) ||
    !pickupSlot ||
    items.length === 0 ||
    items.length > MAX_LINES ||
    !items.every(
      (i) =>
        UUID.test(text(i?.dishId)) &&
        Number.isInteger(i?.quantity) &&
        i.quantity >= 1 &&
        i.quantity <= 20,
    )
  ) {
    return { ok: false, error: "invalid_order" };
  }

  let data: unknown;
  let error: { message: string } | null;
  try {
    ({ data, error } = await adminSupabase().rpc("place_order", {
      p_menu_id: menuId,
      p_phone: phone,
      p_name: name,
      p_pickup_slot: pickupSlot,
      p_notes: notes,
      p_items: items.map((i) => ({ dish_id: i.dishId, quantity: i.quantity })),
    }));
  } catch (e) {
    // e.g. the secret key isn't set: the client sees a gentle error, Adi a log.
    console.error("place_order could not run:", e instanceof Error ? e.message : e);
    return { ok: false, error: "server_error" };
  }
  if (error) {
    const known = DB_ERRORS[error.message];
    if (!known) console.error("place_order failed:", error.message);
    return { ok: false, error: known ?? "server_error" };
  }
  const order = data as SavedOrder;

  // Portions left changed: the next visitors get a fresh menu.
  revalidateTag("menu", "max");

  return {
    ok: true,
    number: order.number,
    totalAgorot: order.total_agorot,
    whatsappUrl: whatsappLink(
      orderMessage(lang, order, { name, phone, pickupSlot, notes }, await fridayOf(menuId)),
    ),
  };
}

async function fridayOf(menuId: string): Promise<string | null> {
  const { data } = await adminSupabase()
    .from("menus")
    .select("friday_date")
    .eq("id", menuId)
    .maybeSingle<{ friday_date: string }>();
  return data?.friday_date ?? null;
}

// The text that arrives in Adi's WhatsApp, in the client's language.
function orderMessage(
  lang: Locale,
  order: SavedOrder,
  who: { name: string; phone: string; pickupSlot: string; notes: string },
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

function whatsappLink(message: string): string | null {
  const number = env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { PlacedOrder, PlaceOrderData, PlaceOrderError } from "@/core/schemas/place-order";
import { orderMessage, whatsappLink, type SavedOrder, type WhatsAppTexts } from "@/core/whatsapp";
import { env } from "@/server/env";
import { logFailure } from "@/server/log";
import { adminSupabase } from "@/server/supabase/admin";
import type { RpcResult } from "@/server/supabase/server";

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

// Saves a checked order through place_order(), which locks the menu,
// re-prices every dish from the database and checks the limits, all in one
// transaction. Returns the order number, the total and the WhatsApp link.
// `texts`: the WhatsApp message's words in the client's language.
export async function placeOrder(
  input: PlaceOrderData,
  texts: WhatsAppTexts,
): Promise<ActionResult<PlacedOrder, PlaceOrderError>> {
  const { lang, menuId, name, phone, pickupSlot, notes, items } = input;

  let data: unknown;
  let error: { message: string; code?: string } | null;
  try {
    ({ data, error } = (await adminSupabase().rpc("place_order", {
      p_menu_id: menuId,
      p_phone: phone,
      p_name: name,
      p_pickup_slot: pickupSlot,
      p_notes: notes,
      p_items: items.map((i) => ({ dish_id: i.dishId, quantity: i.quantity })),
    })) as RpcResult);
  } catch (e) {
    // e.g. Supabase can't be reached: the client sees a gentle error, Adi a
    // log line with no exception text (CA-14).
    logFailure("placeOrder", e, "unreachable");
    return fail("server_error");
  }
  if (error) {
    const known = DB_ERRORS[error.message];
    // Messages can quote the client's name or phone: log the code only.
    if (!known) logFailure("placeOrder", error);
    return fail(known ?? "server_error");
  }
  if (!data) {
    logFailure("placeOrder", undefined, "no_data");
    return fail("server_error");
  }
  const order = data as SavedOrder;

  return ok({
    number: order.number,
    totalAgorot: order.total_agorot,
    whatsappUrl: whatsappLink(
      env.NEXT_PUBLIC_WHATSAPP_NUMBER,
      orderMessage(lang, texts, order, { name, phone, pickupSlot, notes }, await fridayOf(menuId)),
    ),
  });
}

async function fridayOf(menuId: string): Promise<string | null> {
  // The order is already saved: if this read fails, the message just leaves
  // out the date.
  const { data, error } = await adminSupabase()
    .from("menus")
    .select("friday_date")
    .eq("id", menuId)
    .maybeSingle<{ friday_date: string }>();
  if (error) logFailure("placeOrder.friday", error);
  return data?.friday_date ?? null;
}

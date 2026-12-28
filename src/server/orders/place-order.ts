import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { PlacedOrder, PlaceOrderData, PlaceOrderError } from "@/core/schemas/place-order";
import { orderMessage, whatsappLink, type SavedOrder, type WhatsAppTexts } from "@/core/whatsapp";
import { env } from "@/server/env";
import { logFailure } from "@/server/log";
import { adminSupabase } from "@/server/supabase/admin";
import type { RpcResult } from "@/server/supabase/server";
import { visitorId } from "./visitor";

// Error codes raised by place_order() in supabase/migrations/0006.
const DB_ERRORS: Record<string, PlaceOrderError> = {
  menu_closed: "menu_closed",
  bad_pickup_slot: "bad_pickup_slot",
  sold_out: "sold_out",
  too_many_orders: "too_many_orders",
  connection_busy: "connection_busy",
  price_changed: "price_changed",
  empty_order: "invalid_order",
  bad_quantity: "invalid_order",
  unknown_dish: "sold_out", // hidden or taken off the menu meanwhile
};

// Saves a checked order through place_order(), which locks the menu,
// re-prices every dish from the database and checks the limits, all in one
// transaction. A retry of an order already saved (same requestId) gets that
// order back. Returns the order number, the total and the WhatsApp link.
// `texts`: the WhatsApp message's words in the client's language.
export async function placeOrder(
  input: PlaceOrderData,
  texts: WhatsAppTexts,
): Promise<ActionResult<PlacedOrder, PlaceOrderError>> {
  const { lang, requestId, menuId, name, phone, pickupSlot, notes, items, expectedTotal } = input;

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
      p_request_id: requestId,
      p_visitor: await visitorId(),
      p_expected_total: expectedTotal,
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
    changed: order.changed,
    whatsappUrl: whatsappLink(env.NEXT_PUBLIC_WHATSAPP_NUMBER, orderMessage(lang, texts, order)),
  });
}

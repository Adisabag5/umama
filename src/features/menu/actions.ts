"use server";

import { revalidateTag } from "next/cache";
import { invalidCode, type ActionResult } from "@/core/action-result";
import {
  PLACE_ORDER_ERRORS,
  placeOrderFields,
  placeOrderSchema,
  type PlacedOrder,
  type PlaceOrderError,
} from "@/core/schemas/place-order";
import { getDictionary } from "@/i18n/dictionaries";
import { placeOrder as saveOrder } from "@/server/orders/place-order";

export type PlaceOrderResult = ActionResult<PlacedOrder, PlaceOrderError>;

// The public order form. Anyone can call a server action, so the input is
// checked here (core/schemas/place-order.ts) and prices are never taken from
// the browser: place_order() in the database works them out. No sign-in.
// A form action (useActionState): the previous result is not used.
export async function placeOrder(
  _previous: PlaceOrderResult | null,
  form: FormData,
): Promise<PlaceOrderResult> {
  const parsed = placeOrderSchema.safeParse(placeOrderFields(form));
  if (!parsed.success) return invalidCode(parsed.error, PLACE_ORDER_ERRORS, "invalid_order");

  const { whatsapp } = await getDictionary(parsed.data.lang);
  const result = await saveOrder(parsed.data, whatsapp);

  // Portions left changed: the next visitors get a fresh menu.
  if (result.ok) revalidateTag("menu", "max");
  return result;
}

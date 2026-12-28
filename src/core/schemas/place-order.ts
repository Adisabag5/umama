import { z } from "zod";
import type { Cart } from "@/core/cart";
import { DEFAULT_LOCALE, hasLocale, type Locale } from "@/core/locale";
import { MAX_PORTIONS_PER_DISH } from "@/core/menu";
import { normalizeIsraeliMobile } from "@/core/phone";
import { UUID } from "./fields";

export const PLACE_ORDER_ERRORS = [
  "invalid_name",
  "invalid_phone",
  "invalid_order",
  "menu_closed",
  "bad_pickup_slot",
  "sold_out",
  "price_changed",
  "too_many_orders", // from one phone
  "connection_busy", // too many from one internet connection
  "server_error",
  "connection_failed", // set in the browser: no answer came back
] as const;
export type PlaceOrderError = (typeof PLACE_ORDER_ERRORS)[number];

// Refused because the menu changed after the client's page was loaded. The page
// then needs the menu as it is now.
export function menuWasOutdated(error: PlaceOrderError): boolean {
  return ["menu_closed", "bad_pickup_slot", "sold_out", "price_changed"].includes(error);
}

const MAX_LINES = 30;
// Also the limits of the form's own fields.
export const MIN_NAME = 2;
export const MAX_NAME = 60;
export const MAX_NOTES = 500;

// Text as the order form sends it; anything else counts as empty.
const text = z.unknown().transform((v) => (typeof v === "string" ? v.trim() : ""));

// What the order form sends. Anyone can POST to a server action, so every
// field is checked here, and prices are never taken from the browser (the total
// is only compared). The checks run in this order; the first failing one decides the error.
export const placeOrderSchema = z.object(
  {
    // A hidden trap field: people leave it empty, bots fill it. A bot gets a
    // normal-looking failure and nothing is saved.
    website: text.refine((v) => v === "", "invalid_order"),
    lang: text.transform((v): Locale => (hasLocale(v) ? v : DEFAULT_LOCALE)),
    name: text.refine((v) => v.length >= MIN_NAME && v.length <= MAX_NAME, "invalid_name"),
    phone: text.transform((v, ctx) => {
      const phone = normalizeIsraeliMobile(v);
      if (!phone) {
        ctx.addIssue({ code: "custom", message: "invalid_phone" });
        return z.NEVER;
      }
      return phone;
    }),
    notes: text.transform((v) => v.slice(0, MAX_NOTES)),
    // The same for every retry of one order, so it is saved once.
    requestId: text.pipe(z.string().regex(UUID, "invalid_order")),
    menuId: text.pipe(z.string().regex(UUID, "invalid_order")),
    pickupSlot: text.pipe(z.string().min(1, "invalid_order")),
    items: z
      .array(
        z.object(
          {
            dishId: text.pipe(z.string().regex(UUID, "invalid_order")),
            quantity: z
              .number("invalid_order")
              .int("invalid_order")
              .min(1, "invalid_order")
              .max(MAX_PORTIONS_PER_DISH, "invalid_order"),
          },
          "invalid_order",
        ),
        "invalid_order",
      )
      .min(1, "invalid_order")
      .max(MAX_LINES, "invalid_order"),
    // The total the client saw, in agorot. Only compared with the real one, so
    // nobody pays a price they weren't shown.
    expectedTotal: z.number("invalid_order").int("invalid_order").min(0, "invalid_order"),
  },
  "invalid_order",
);

export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

// The order form's FormData as the schema's input. Each cart line is a pair
// of hidden fields, `dish` and `quantity`, in the same order.
export function placeOrderFields(form: FormData): PlaceOrderInput {
  const quantities = form.getAll("quantity");
  return {
    website: form.get("website"),
    lang: form.get("lang"),
    name: form.get("name"),
    phone: form.get("phone"),
    notes: form.get("notes"),
    requestId: form.get("requestId"),
    menuId: form.get("menuId"),
    pickupSlot: form.get("pickupSlot"),
    items: form.getAll("dish").map((dishId, i) => ({
      dishId,
      quantity: typeof quantities[i] === "string" ? Number(quantities[i]) : NaN,
    })),
    expectedTotal: Number(form.get("expectedTotal") ?? NaN),
  };
}

// Why this form can't be sent yet, or null. Only what the server would answer
// less clearly: it reports a missing pickup time as "invalid_order".
export function orderNotReady(form: FormData): PlaceOrderError | null {
  return form.get("pickupSlot") ? null : "bad_pickup_slot";
}

// The cart a form sent.
export function submittedCart(form: FormData): Cart {
  const quantities = form.getAll("quantity");
  return Object.fromEntries(
    form.getAll("dish").map((d, i) => [typeof d === "string" ? d : "", Number(quantities[i])]),
  );
}
export type PlaceOrderData = z.output<typeof placeOrderSchema>;

// What the client sees once the order is saved.
export type PlacedOrder = {
  number: number;
  totalAgorot: number;
  // This order was already saved by an earlier try, and the last one asked for
  // something else: those changes are not in it.
  changed: boolean;
  whatsappUrl: string | null; // null when Adi's number isn't set up
};

import { z } from "zod";
import { positiveInt, shekelsToAgorot } from "@/core/form-values";
import { isFriday, israelLocalToIso } from "@/core/kitchen-time";
import { MENU_STATUSES } from "@/core/menu";
import { adminId, formText } from "./fields";

export const MENU_ERRORS = [
  "not_friday",
  "date_passed",
  "menu_exists",
  "bad_menu",
  "bad_deadline",
  "bad_pickup_slots",
  "bad_status",
  "bad_dish",
  "bad_menu_price",
  "bad_limit",
  "open_without_dishes",
  "save_failed",
  "items_not_saved",
  "copy_failed",
  "delete_failed",
  "menu_has_orders",
] as const;
export type MenuError = (typeof MENU_ERRORS)[number];

const MAX_PICKUP_SLOTS = 10;
const MAX_SLOT_LENGTH = 40;

export const menuIdSchema = adminId("bad_menu");

// "New menu": a Friday, and whether to start from the last menu's dishes.
export const newMenuSchema = z.object({
  friday_date: formText(10).refine(isFriday, "not_friday"),
  copy: z.unknown().transform((v) => v === "on"),
});
export type NewMenuData = z.output<typeof newMenuSchema>;

export function newMenuFields(form: FormData): Record<keyof NewMenuData, unknown> {
  return { friday_date: form.get("friday_date"), copy: form.get("copy") };
}

// One dish on the menu, as the editor sends it.
const menuDishSchema = z.object({
  dish_id: z
    .unknown()
    .transform((v) => (typeof v === "string" ? v : ""))
    .pipe(adminId("bad_dish")),
  price_agorot: formText(10).transform((v, ctx) => {
    const agorot = shekelsToAgorot(v);
    if (Number.isNaN(agorot)) {
      ctx.addIssue({ code: "custom", message: "bad_menu_price" });
      return z.NEVER;
    }
    return agorot;
  }),
  portion_limit: formText(10).transform((v, ctx) => {
    const limit = positiveInt(v);
    if (Number.isNaN(limit)) {
      ctx.addIssue({ code: "custom", message: "bad_limit" });
      return z.NEVER;
    }
    return limit;
  }),
});

// The whole menu editor: deadline, pickup times, status and dishes. Checked
// in this order; the first failing check decides the error shown.
export const menuFormSchema = z
  .object({
    order_deadline: formText(16).transform((v, ctx) => {
      const iso = israelLocalToIso(v);
      if (!iso) {
        ctx.addIssue({ code: "custom", message: "bad_deadline" });
        return z.NEVER;
      }
      return iso;
    }),
    pickup_slots: formText()
      .transform((v) =>
        v
          .split("\n")
          .map((s) => s.trim().slice(0, MAX_SLOT_LENGTH))
          .filter(Boolean),
      )
      .refine((s) => s.length >= 1 && s.length <= MAX_PICKUP_SLOTS, "bad_pickup_slots"),
    status: formText(10).pipe(z.enum(MENU_STATUSES, "bad_status")),
    dishes: z.array(menuDishSchema),
  })
  .refine((m) => m.status !== "open" || m.dishes.length > 0, "open_without_dishes");
export type MenuFormData = z.output<typeof menuFormSchema>;

// The form input behind a schema path: "dishes.2.portion_limit" is the limit
// field of the third ticked dish (`dishIds`, in the order the form sent them).
export function menuInputName(path: string, dishIds: readonly string[]): string {
  const m = /^dishes\.(\d+)\.(\w+)$/.exec(path);
  if (!m) return path;
  const id = dishIds[Number(m[1])] ?? "";
  if (m[2] === "price_agorot") return `price_${id}`;
  if (m[2] === "portion_limit") return `limit_${id}`;
  return "dish";
}

export function menuFormFields(form: FormData): Record<keyof MenuFormData, unknown> {
  return {
    order_deadline: form.get("order_deadline"),
    pickup_slots: form.get("pickup_slots"),
    status: form.get("status"),
    dishes: form.getAll("dish").map((id) => {
      const dishId = typeof id === "string" ? id : "";
      return {
        dish_id: dishId,
        price_agorot: form.get(`price_${dishId}`),
        portion_limit: form.get(`limit_${dishId}`),
      };
    }),
  };
}

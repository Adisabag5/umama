import { z } from "zod";
import { shekelsToAgorot } from "@/core/form-values";
import { DISH_CATEGORIES } from "@/core/menu";
import { adminId, formText } from "./fields";

export const DISH_ERRORS = [
  "bad_category",
  "missing_name",
  "bad_price",
  "bad_sort_order",
  "bad_photo",
  "bad_dish",
  "save_failed",
  "delete_failed",
  "dish_ordered",
] as const;
export type DishError = (typeof DISH_ERRORS)[number];

// The dish form. Checked in this order; the first failing check decides
// the error shown.
export const dishFormSchema = z.object({
  category: formText(10).pipe(z.enum(DISH_CATEGORIES, "bad_category")),
  name_he: formText(80).pipe(z.string().min(1, "missing_name")),
  name_en: formText(80).pipe(z.string().min(1, "missing_name")),
  price_agorot: formText(10).transform((v, ctx) => {
    const agorot = shekelsToAgorot(v);
    if (agorot === null || Number.isNaN(agorot)) {
      ctx.addIssue({ code: "custom", message: "bad_price" });
      return z.NEVER;
    }
    return agorot;
  }),
  sort_order: formText(6).transform((v, ctx) => {
    const n = Number(v || "0");
    if (!Number.isInteger(n)) {
      ctx.addIssue({ code: "custom", message: "bad_sort_order" });
      return z.NEVER;
    }
    return n;
  }),
  note_he: formText(120),
  note_en: formText(120),
  description_he: formText(),
  description_en: formText(),
  // Which photos are allowed is checked by server/admin/dishes/save-dish.ts, against
  // the stored dish — the form sends no "previous photo" (U-04).
  photo_url: formText(500),
  active: z.unknown().transform((v) => v === "on"),
});

export type DishFormData = z.output<typeof dishFormSchema>;

// The dish being saved: null for a new one.
export const dishIdSchema = adminId("bad_dish").nullable();
export const existingDishIdSchema = adminId("bad_dish");

// The form input behind a schema path (for field errors).
export function dishInputName(path: string): string {
  return path === "price_agorot" ? "price" : path;
}

// The fields of a FormData the dish form sends.
export function dishFormFields(form: FormData): Record<keyof DishFormData, unknown> {
  return {
    category: form.get("category"),
    name_he: form.get("name_he"),
    name_en: form.get("name_en"),
    price_agorot: form.get("price"),
    sort_order: form.get("sort_order"),
    note_he: form.get("note_he"),
    note_en: form.get("note_en"),
    description_he: form.get("description_he"),
    description_en: form.get("description_en"),
    photo_url: form.get("photo_url"),
    active: form.get("active"),
  };
}

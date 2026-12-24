import { TICKED } from "@/components/ui/form/checkbox-field";
import type { AdminDishForEdit } from "@/core/admin-views";
import { agorotToShekels } from "@/core/form-values";
import { DISH_CATEGORIES } from "@/core/menu";

// The saved dish as the form's text values; null: an empty form for a new one.
export function dishDraft(dish: AdminDishForEdit | null) {
  return {
    name_he: dish?.name_he ?? "",
    name_en: dish?.name_en ?? "",
    note_he: dish?.note_he ?? "",
    note_en: dish?.note_en ?? "",
    description_he: dish?.description_he ?? "",
    description_en: dish?.description_en ?? "",
    category: dish?.category ?? DISH_CATEGORIES[0],
    price: agorotToShekels(dish?.price_agorot ?? null),
    sort_order: String(dish?.sort_order ?? 0),
    active: (dish?.active ?? true) ? TICKED : "",
    photo_url: dish?.photo_url ?? "",
  };
}

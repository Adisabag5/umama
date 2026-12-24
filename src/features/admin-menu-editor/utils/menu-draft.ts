import { TICKED } from "@/components/ui/form/checkbox-field";
import type { AdminEditorMenu } from "@/core/admin-views";
import { isoToIsraelLocal } from "@/core/kitchen-time";
import type { EditorDish } from "@/core/menu-editor";

// The form's names for one dish's fields. price_ and limit_ are also the names
// it sends (core/schemas/admin-menu.ts); the tick is sent as "dish".
export const dishFields = (dishId: string) => ({
  onMenu: `on_menu_${dishId}`,
  price: `price_${dishId}`,
  limit: `limit_${dishId}`,
});

// The saved menu as the form's text values.
export function menuDraft(
  menu: AdminEditorMenu,
  dishes: readonly EditorDish[],
): Record<string, string> {
  const draft: Record<string, string> = {
    status: menu.status,
    order_deadline: isoToIsraelLocal(menu.order_deadline),
    pickup_slots: menu.pickup_slots.join("\n"),
  };
  for (const dish of dishes) {
    const names = dishFields(dish.id);
    draft[names.onMenu] = dish.checked ? TICKED : "";
    draft[names.price] = dish.price;
    draft[names.limit] = dish.limit;
  }
  return draft;
}

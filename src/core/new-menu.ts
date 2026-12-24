import type { MenuItemRow, MenuRow } from "./db-types";
import { addDays, israelLocalToIso } from "./kitchen-time";
import { DEFAULT_PICKUP_SLOTS } from "./menu";
import type { MenuFormData } from "./schemas/admin-menu";

// The rules of a weekly menu.

export type PreviousMenu = Pick<MenuRow, "id" | "pickup_slots">;
export type NewMenu = Pick<MenuRow, "friday_date" | "pickup_slots" | "status"> & {
  order_deadline: string | null;
};
// A dish on a menu, with that week's price and limit.
export type MenuDish = Pick<
  MenuItemRow,
  "dish_id" | "price_agorot" | "portion_limit" | "sort_order"
>;

// Orders close on Wednesday at 22:00, Israel time.
export function defaultDeadline(friday: string): string | null {
  return israelLocalToIso(`${addDays(friday, -2)}T22:00`);
}

// A new menu starts hidden, with the pickup times of the one before it.
export function newMenu(friday: string, previous: PreviousMenu | null): NewMenu {
  return {
    friday_date: friday,
    order_deadline: defaultDeadline(friday),
    pickup_slots: previous?.pickup_slots?.length ? previous.pickup_slots : DEFAULT_PICKUP_SLOTS,
    status: "draft",
  };
}

// The dishes ticked in the editor, in the order they were sent.
export function menuDishes(dishes: MenuFormData["dishes"]): MenuDish[] {
  return dishes.map((dish, index) => ({ ...dish, sort_order: index }));
}

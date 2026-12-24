import type { DishCategory, MenuStatus, OrderStatus } from "./db-types";

// The menu groups, in the order they appear on the page.
export const DISH_CATEGORIES = [
  "mains",
  "sides",
  "salads",
] as const satisfies readonly DishCategory[];

export const MENU_STATUSES = ["draft", "open", "closed"] as const satisfies readonly MenuStatus[];

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "paid",
  "picked_up",
  "cancelled",
] as const satisfies readonly OrderStatus[];

// A new menu starts with these pickup times (unless the last menu had others).
export const DEFAULT_PICKUP_SLOTS = ["12:00–13:00", "13:00–14:00", "14:00–15:00"];

// The most portions of one dish in one order (also checked in place_order()).
export const MAX_PORTIONS_PER_DISH = 20;

// Can clients order from this menu now? Checked again by place_order().
export function takesOrders(
  menu: { status: MenuStatus; order_deadline: string },
  now: Date,
): boolean {
  return menu.status === "open" && now < new Date(menu.order_deadline);
}

// The menu clients see: the nearest one that takes orders. When none does, the
// nearest one, shown as closed. `menus` is the published ones from today on,
// nearest first.
export function pickCurrentMenu<M extends { status: MenuStatus; order_deadline: string }>(
  menus: readonly M[],
  now: Date,
): M | null {
  return menus.find((m) => takesOrders(m, now)) ?? menus[0] ?? null;
}

export type CurrentMenuDish = {
  id: string;
  category: DishCategory;
  name: { he: string; en: string };
  note: { he: string; en: string };
  description: { he: string; en: string };
  priceAgorot: number; // this week's price
  photoUrl: string | null;
  portionsLeft: number | null; // null = no limit
};

export type CurrentMenu = {
  id: string;
  fridayDate: string; // YYYY-MM-DD
  orderDeadline: string; // ISO timestamp
  pickupSlots: string[];
  // Open for orders when this was loaded. The page can be up to about a minute
  // behind; the order itself is checked again on the server.
  ordersOpen: boolean;
  dishes: CurrentMenuDish[];
};

// One dish as the menu page shows it, already in the page's language.
export type MenuDish = {
  id: string;
  category: DishCategory;
  name: string;
  note: string;
  description: string;
  priceAgorot: number; // for display and the cart total; the server re-prices
  photo: string | null;
  portionsLeft: number | null; // null = no limit
};

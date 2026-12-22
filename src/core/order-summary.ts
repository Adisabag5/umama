import type { AdminMenuChoice, AdminOrder } from "./admin-views";

// The menu the orders page shows: the one picked in the address (?menu=),
// else the nearest upcoming Friday, else the latest. `menus` is newest first.
export function pickOrdersMenu(
  menus: readonly AdminMenuChoice[],
  picked: string | undefined,
  today: string,
): AdminMenuChoice | undefined {
  const upcoming = [...menus].reverse().find((m) => m.friday_date >= today);
  return menus.find((m) => m.id === picked) ?? upcoming ?? menus[0];
}

export type OrdersSummary = {
  activeCount: number;
  revenueAgorot: number;
  paidCount: number;
  // What to cook: each dish and how many portions, most first.
  toCook: { name: string; quantity: number }[];
};

// Cancelled orders don't count.
export function summarizeOrders(orders: readonly AdminOrder[]): OrdersSummary {
  const active = orders.filter((o) => o.status !== "cancelled");
  const toCook = new Map<string, { name: string; quantity: number }>();
  for (const o of active) {
    for (const i of o.order_items) {
      const row = toCook.get(i.dish_id) ?? { name: i.dish_name_he, quantity: 0 };
      row.quantity += i.quantity;
      toCook.set(i.dish_id, row);
    }
  }
  return {
    activeCount: active.length,
    revenueAgorot: active.reduce((sum, o) => sum + o.total_agorot, 0),
    paidCount: active.filter((o) => o.status === "paid" || o.status === "picked_up").length,
    toCook: [...toCook.values()].sort((a, b) => b.quantity - a.quantity),
  };
}

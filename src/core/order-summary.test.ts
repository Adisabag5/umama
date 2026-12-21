import { describe, expect, it } from "vitest";
import type { AdminMenuChoice, AdminOrder } from "./admin-views";
import type { OrderStatus } from "./db-types";
import { pickOrdersMenu, summarizeOrders } from "./order-summary";

function order(
  number: number,
  status: OrderStatus,
  total: number,
  items: [dishId: string, name: string, quantity: number][],
): AdminOrder {
  return {
    id: `order-${number}`,
    number,
    menu_id: "menu",
    client_id: "client",
    pickup_slot: "12:00–13:00",
    client_notes: "",
    status,
    total_agorot: total,
    created_at: "2026-12-15T10:00:00Z",
    clients: { name: "Dana", phone: "+972501234567", notes: "" },
    order_items: items.map(([dish_id, dish_name_he, quantity]) => ({
      dish_id,
      dish_name_he,
      quantity,
    })),
  };
}

describe("summarizeOrders", () => {
  const orders = [
    order(1, "new", 9000, [["chicken", "עוף", 2]]),
    order(2, "paid", 4500, [
      ["chicken", "עוף", 1],
      ["rice", "אורז", 3],
    ]),
    order(3, "picked_up", 1500, [["rice", "אורז", 1]]),
    order(4, "cancelled", 99900, [["chicken", "עוף", 10]]),
  ];

  it("leaves cancelled orders out of every number", () => {
    const s = summarizeOrders(orders);
    expect(s.activeCount).toBe(3);
    expect(s.revenueAgorot).toBe(15000);
    expect(s.paidCount).toBe(2); // paid + picked up
  });

  it("adds up what to cook per dish, most first", () => {
    expect(summarizeOrders(orders).toCook).toEqual([
      { name: "אורז", quantity: 4 },
      { name: "עוף", quantity: 3 },
    ]);
  });

  it("is all zeros with no orders", () => {
    expect(summarizeOrders([])).toEqual({
      activeCount: 0,
      revenueAgorot: 0,
      paidCount: 0,
      toCook: [],
    });
  });
});

describe("pickOrdersMenu", () => {
  // Newest first, as server/admin/orders.ts returns them.
  const menus: AdminMenuChoice[] = [
    { id: "jan1", friday_date: "2027-01-01", status: "draft" },
    { id: "dec25", friday_date: "2026-12-25", status: "open" },
    { id: "dec18", friday_date: "2026-12-18", status: "closed" },
  ];

  it("takes the menu picked in the address", () => {
    expect(pickOrdersMenu(menus, "dec18", "2026-12-20")?.id).toBe("dec18");
  });
  it("else the nearest Friday from today on", () => {
    expect(pickOrdersMenu(menus, undefined, "2026-12-20")?.id).toBe("dec25");
    expect(pickOrdersMenu(menus, "unknown", "2026-12-25")?.id).toBe("dec25");
  });
  it("else the latest menu", () => {
    expect(pickOrdersMenu(menus, undefined, "2027-02-01")?.id).toBe("jan1");
  });
  it("is undefined when there are no menus", () => {
    expect(pickOrdersMenu([], undefined, "2026-12-20")).toBeUndefined();
  });
});

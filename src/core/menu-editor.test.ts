import { describe, expect, it } from "vitest";
import type { AdminEditorDishRow } from "./admin-views";
import { editorDishes } from "./menu-editor";

const dish = (
  id: string,
  category: AdminEditorDishRow["category"],
  sort_order: number,
  active = true,
): AdminEditorDishRow => ({ id, category, name_he: id, price_agorot: 4500, active, sort_order });

describe("editorDishes", () => {
  const dishes = [
    dish("salad", "salads", 0),
    dish("rice", "sides", 1),
    dish("chicken", "mains", 2),
    dish("beef", "mains", 1),
    dish("old", "mains", 0, false), // hidden, not on the menu
    dish("hidden-on-menu", "sides", 0, false),
  ];
  const items = [
    { menu_id: "m", dish_id: "chicken", price_agorot: 5000, portion_limit: 8, sort_order: 0 },
    {
      menu_id: "m",
      dish_id: "hidden-on-menu",
      price_agorot: null,
      portion_limit: null,
      sort_order: 1,
    },
  ];
  const rows = editorDishes(dishes, items, (c) => `group:${c}`);

  it("shows hidden dishes only when they are already on the menu", () => {
    expect(rows.map((r) => r.id)).not.toContain("old");
    expect(rows.find((r) => r.id === "hidden-on-menu")?.hidden).toBe(true);
  });

  it("orders by group, then dishes on the menu first, then the dish order", () => {
    expect(rows.map((r) => r.id)).toEqual(["chicken", "beef", "hidden-on-menu", "rice", "salad"]);
  });

  it("fills the week's price and limit from the menu", () => {
    const chicken = rows.find((r) => r.id === "chicken");
    expect(chicken).toMatchObject({ checked: true, price: "50", limit: "8", group: "group:mains" });
    expect(rows.find((r) => r.id === "beef")).toMatchObject({
      checked: false,
      price: "",
      limit: "",
    });
  });
});

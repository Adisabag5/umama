import { describe, expect, it } from "vitest";
import { DEFAULT_PICKUP_SLOTS } from "./menu";
import { defaultDeadline, menuDishes, newMenu } from "./new-menu";

describe("new menu", () => {
  it("closes on the Wednesday before, 22:00 in Israel, in winter and summer time", () => {
    expect(defaultDeadline("2099-01-02")).toBe("2098-12-31T20:00:00.000Z");
    expect(defaultDeadline("2026-07-10")).toBe("2026-07-08T19:00:00.000Z");
  });

  it("starts hidden, with the pickup times of the menu before", () => {
    const menu = newMenu("2099-01-02", { id: "m", pickup_slots: ["9:00"] });
    expect(menu).toMatchObject({ status: "draft", pickup_slots: ["9:00"] });
  });

  it.each([null, { id: "m", pickup_slots: [] }])(
    "no pickup times before: the usual ones",
    (old) => {
      expect(newMenu("2099-01-02", old).pickup_slots).toEqual(DEFAULT_PICKUP_SLOTS);
    },
  );

  it("numbers the dishes in the order they were sent", () => {
    const dish = { price_agorot: null, portion_limit: null };
    const rows = menuDishes([
      { ...dish, dish_id: "b" },
      { ...dish, dish_id: "a" },
    ]);
    expect(rows.map((r) => [r.dish_id, r.sort_order])).toEqual([
      ["b", 0],
      ["a", 1],
    ]);
  });
});

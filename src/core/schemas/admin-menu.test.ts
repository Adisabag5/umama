import { describe, expect, it } from "vitest";
import { invalid } from "@/core/action-result";
import {
  MENU_ERRORS,
  menuFormFields,
  menuFormSchema,
  newMenuFields,
  newMenuSchema,
} from "./admin-menu";

const DISH_A = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const DISH_B = "1a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

function menuForm(fields: Record<string, string>, dishes: Record<string, readonly string[]> = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  for (const [id, [price = "", limit = ""]] of Object.entries(dishes)) {
    f.append("dish", id);
    f.set(`price_${id}`, price);
    f.set(`limit_${id}`, limit);
  }
  return f;
}
const valid = {
  order_deadline: "2026-12-16T22:00",
  pickup_slots: "12:00–13:00\n\n 13:00–14:00 \n",
  status: "open",
};
const codeFor = (f: FormData) => {
  const r = menuFormSchema.safeParse(menuFormFields(f));
  return r.success ? null : invalid(r.error, MENU_ERRORS, "save_failed").error.code;
};

describe("menuFormSchema", () => {
  it("reads the menu editor", () => {
    const parsed = menuFormSchema.parse(
      menuFormFields(menuForm(valid, { [DISH_A]: ["50", "8"], [DISH_B]: ["", ""] })),
    );
    expect(parsed).toEqual({
      order_deadline: "2026-12-16T20:00:00.000Z",
      pickup_slots: ["12:00–13:00", "13:00–14:00"],
      status: "open",
      dishes: [
        { dish_id: DISH_A, price_agorot: 5000, portion_limit: 8 },
        { dish_id: DISH_B, price_agorot: null, portion_limit: null },
      ],
    });
  });

  it.each([
    [{ order_deadline: "" }, {}, "bad_deadline"],
    [{ pickup_slots: "\n \n" }, {}, "bad_pickup_slots"],
    [
      { pickup_slots: Array.from({ length: 11 }, (_, i) => `${i}:00`).join("\n") },
      {},
      "bad_pickup_slots",
    ],
    [{ status: "published" }, {}, "bad_status"],
    [{}, { "not-an-id": ["", ""] }, "bad_dish"],
    [{}, { [DISH_A]: ["abc", ""] }, "bad_menu_price"],
    [{}, { [DISH_A]: ["", "0"] }, "bad_limit"],
    [{ status: "open" }, {}, "open_without_dishes"],
  ])("rejects %j %j with %s", (change, dishes, code) => {
    expect(codeFor(menuForm({ ...valid, ...change }, dishes))).toBe(code);
  });

  it("allows a draft without dishes", () => {
    expect(codeFor(menuForm({ ...valid, status: "draft" }))).toBeNull();
  });
});

describe("newMenuSchema", () => {
  const f = (date: string, copy?: string) => {
    const d = new FormData();
    d.set("friday_date", date);
    if (copy) d.set("copy", copy);
    return newMenuFields(d);
  };
  it("takes a Friday and the copy box", () => {
    expect(newMenuSchema.parse(f("2026-12-18", "on"))).toEqual({
      friday_date: "2026-12-18",
      copy: true,
    });
    expect(newMenuSchema.parse(f("2026-12-18")).copy).toBe(false);
  });
  it("rejects a day that isn't a Friday", () => {
    const r = newMenuSchema.safeParse(f("2026-12-17"));
    expect(r.success ? null : r.error.issues[0]?.message).toBe("not_friday");
  });
});

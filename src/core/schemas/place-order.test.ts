import { describe, expect, it } from "vitest";
import { invalid } from "@/core/action-result";
import {
  menuWasOutdated,
  orderNotReady,
  PLACE_ORDER_ERRORS,
  placeOrderSchema,
} from "./place-order";

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const DISH = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

const valid = {
  lang: "en",
  requestId: "5d6e7f80-1a2b-4c3d-8e4f-5a6b7c8d9e0f",
  menuId: MENU,
  name: "  Dana  ",
  phone: "050-123-4567",
  pickupSlot: "12:00–13:00",
  notes: " no nuts ",
  website: "",
  items: [{ dishId: DISH, quantity: 2 }],
  expectedTotal: 9000,
};

// The error code the action would return for this input.
const codeFor = (input: unknown) => {
  const r = placeOrderSchema.safeParse(input);
  return r.success ? null : invalid(r.error, PLACE_ORDER_ERRORS, "invalid_order").error.code;
};

describe("placeOrderSchema", () => {
  it("cleans a valid order", () => {
    expect(placeOrderSchema.parse(valid)).toEqual({
      ...valid,
      name: "Dana",
      phone: "+972501234567",
      notes: "no nuts",
    });
  });

  it("has no price: the server prices the order and only compares the total", () => {
    const parsed = placeOrderSchema.parse({
      ...valid,
      total: 1,
      items: [{ ...valid.items[0], price: 1 }],
    });
    expect(parsed).not.toHaveProperty("total");
    expect(parsed.items[0]).not.toHaveProperty("price");
  });

  it("falls back to Hebrew for an unknown language", () => {
    expect(placeOrderSchema.parse({ ...valid, lang: "fr" }).lang).toBe("he");
  });

  it("cuts long notes to 500 characters", () => {
    expect(placeOrderSchema.parse({ ...valid, notes: "x".repeat(600) }).notes).toHaveLength(500);
  });

  it("treats a filled trap field as a bad order, before anything else", () => {
    expect(codeFor({ ...valid, website: "spam", name: "" })).toBe("invalid_order");
  });

  it.each([
    [{ name: "D" }, "invalid_name"],
    [{ name: "x".repeat(61) }, "invalid_name"],
    [{ name: 42 }, "invalid_name"],
    [{ phone: "02-123-4567" }, "invalid_phone"],
    [{ menuId: "not-a-uuid" }, "invalid_order"],
    [{ pickupSlot: "  " }, "invalid_order"],
    [{ requestId: undefined }, "invalid_order"],
    [{ requestId: "1" }, "invalid_order"],
    [{ items: [] }, "invalid_order"],
    [{ items: Array.from({ length: 31 }, () => ({ dishId: DISH, quantity: 1 })) }, "invalid_order"],
    [{ items: [{ dishId: DISH, quantity: 0 }] }, "invalid_order"],
    [{ items: [{ dishId: DISH, quantity: 21 }] }, "invalid_order"],
    [{ items: [{ dishId: DISH, quantity: 1.5 }] }, "invalid_order"],
    [{ items: [{ dishId: DISH, quantity: "2" }] }, "invalid_order"],
    [{ items: [{ dishId: "x", quantity: 1 }] }, "invalid_order"],
    [{ expectedTotal: undefined }, "invalid_order"],
    [{ expectedTotal: -1 }, "invalid_order"],
    [{ items: "lots" }, "invalid_order"],
  ])("rejects %j with %s", (change, code) => {
    expect(codeFor({ ...valid, ...change })).toBe(code);
  });

  it("reports the name before the phone, as the form shows them", () => {
    expect(codeFor({ ...valid, name: "", phone: "" })).toBe("invalid_name");
  });

  it("rejects input that isn't an object", () => {
    expect(codeFor(null)).toBe("invalid_order");
    expect(codeFor("order")).toBe("invalid_order");
  });
});

describe("orderNotReady", () => {
  const form = (pickupSlot?: string) => {
    const data = new FormData();
    if (pickupSlot !== undefined) data.set("pickupSlot", pickupSlot);
    return data;
  };

  it("asks for a pickup time when none was chosen", () => {
    expect(orderNotReady(form())).toBe("bad_pickup_slot");
    expect(orderNotReady(form(""))).toBe("bad_pickup_slot");
  });

  it("lets a form with a pickup time through", () => {
    expect(orderNotReady(form("12:00–13:00"))).toBeNull();
  });
});

it("a refusal because the menu changed asks for the new menu; the others don't", () => {
  expect(PLACE_ORDER_ERRORS.filter(menuWasOutdated)).toEqual([
    "menu_closed",
    "bad_pickup_slot",
    "sold_out",
    "price_changed",
  ]);
});

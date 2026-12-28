import { describe, expect, it } from "vitest";
import {
  availableCart,
  cartCount,
  cartLines,
  cartTotal,
  isSoldOut,
  lineTotal,
  maxPortions,
  sameCart,
  setQuantity,
  type CartDish,
} from "./cart";

const chicken: CartDish = { id: "c", name: "Chicken", priceAgorot: 4500, portionsLeft: null };
const rice: CartDish = { id: "r", name: "Rice", priceAgorot: 1550, portionsLeft: 3 };

describe("maxPortions", () => {
  it.each([
    [null, 20],
    [3, 3],
    [50, 20],
    [0, 0],
  ])("with %s portions left, allows %i", (portionsLeft, max) => {
    expect(maxPortions({ portionsLeft })).toBe(max);
  });
});

it("a dish is sold out only when none are left; no limit is not sold out", () => {
  expect(isSoldOut({ portionsLeft: 0 })).toBe(true);
  expect(isSoldOut({ portionsLeft: 1 })).toBe(false);
  expect(isSoldOut({ portionsLeft: null })).toBe(false);
});

describe("setQuantity", () => {
  it("changes one dish and leaves the others and the old cart alone", () => {
    const cart = { c: 1, r: 1 };
    expect(setQuantity(cart, rice, 2)).toEqual({ c: 1, r: 2 });
    expect(cart).toEqual({ c: 1, r: 1 });
  });

  it("never goes above the most allowed", () => {
    expect(setQuantity({}, rice, 4)).toEqual({ r: 3 });
    expect(setQuantity({}, chicken, 21)).toEqual({ c: 20 });
  });

  it("takes the dish out at zero or below", () => {
    expect(setQuantity({ c: 1 }, chicken, 0)).toEqual({});
    expect(setQuantity({ c: 1 }, chicken, -1)).toEqual({});
  });
});

describe("cartLines", () => {
  it("lists what was chosen in the menu's order", () => {
    expect(cartLines({ r: 1, c: 2 }, [chicken, rice])).toEqual([
      { dishId: "c", name: "Chicken", quantity: 2, priceAgorot: 4500 },
      { dishId: "r", name: "Rice", quantity: 1, priceAgorot: 1550 },
    ]);
  });

  it("leaves out dishes not chosen, and dishes no longer on the menu", () => {
    expect(cartLines({ gone: 2 }, [chicken])).toEqual([]);
  });
});

describe("availableCart", () => {
  it("keeps what can still be ordered, and leaves the old cart alone", () => {
    const cart = { c: 2, r: 3 };
    expect(availableCart(cart, [chicken, rice])).toEqual(cart);
    expect(availableCart(cart, [chicken, { ...rice, portionsLeft: 1 }])).toEqual({ c: 2, r: 1 });
    expect(cart).toEqual({ c: 2, r: 3 });
  });

  it("drops dishes that sold out or left the menu", () => {
    expect(availableCart({ c: 2, r: 3 }, [{ ...rice, portionsLeft: 0 }])).toEqual({});
  });
});

it("adds up a line, the total and the number of portions", () => {
  const lines = cartLines({ c: 2, r: 3 }, [chicken, rice]);
  expect(lines.map(lineTotal)).toEqual([9000, 4650]);
  expect(cartTotal(lines)).toBe(13650);
  expect(cartCount(lines)).toBe(5);
  expect(cartTotal([])).toBe(0);
});

it("two carts are the same with the same dishes and quantities, in any order", () => {
  expect(sameCart({ c: 1, r: 2 }, { r: 2, c: 1 })).toBe(true);
  expect(sameCart({ c: 1 }, { c: 2 })).toBe(false);
  expect(sameCart({ c: 1 }, { c: 1, r: 1 })).toBe(false);
  expect(sameCart({ c: 1 }, { r: 1 })).toBe(false);
});

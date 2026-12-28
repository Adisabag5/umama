import { MAX_PORTIONS_PER_DISH } from "./menu";

// The cart's rules. They only help the client: place_order() in the database
// prices and checks every order again.

// Dish id → quantity. A dish that isn't in the cart has no entry.
export type Cart = Record<string, number>;

// What the rules need to know about a dish.
export type CartDish = {
  id: string;
  name: string;
  priceAgorot: number;
  portionsLeft: number | null; // null = no limit
};

export type CartLine = {
  dishId: string;
  name: string;
  quantity: number;
  priceAgorot: number;
};

// The most portions of this dish one order can have.
export function maxPortions(dish: Pick<CartDish, "portionsLeft">): number {
  return Math.min(MAX_PORTIONS_PER_DISH, dish.portionsLeft ?? MAX_PORTIONS_PER_DISH);
}

export function isSoldOut(dish: Pick<CartDish, "portionsLeft">): boolean {
  return dish.portionsLeft === 0;
}

// The cart with this many of the dish: never below zero or above the most
// allowed. Zero takes the dish out.
export function setQuantity(
  cart: Cart,
  dish: Pick<CartDish, "id" | "portionsLeft">,
  quantity: number,
): Cart {
  const next = Math.max(0, Math.min(maxPortions(dish), quantity));
  const rest = { ...cart };
  delete rest[dish.id];
  return next === 0 ? rest : { ...rest, [dish.id]: next };
}

// What can still be ordered of this cart: dishes that left the menu or sold
// out are gone, and no dish is above the most allowed now.
export function availableCart(cart: Cart, dishes: readonly CartDish[]): Cart {
  return dishes.reduce<Cart>((now, d) => setQuantity(now, d, cart[d.id] ?? 0), {});
}

// What is in the cart, in the menu's order.
export function cartLines(cart: Cart, dishes: readonly CartDish[]): CartLine[] {
  return dishes
    .map((d) => ({
      dishId: d.id,
      name: d.name,
      quantity: cart[d.id] ?? 0,
      priceAgorot: d.priceAgorot,
    }))
    .filter((line) => line.quantity > 0);
}

export function lineTotal(line: Pick<CartLine, "quantity" | "priceAgorot">): number {
  return line.quantity * line.priceAgorot;
}

export function cartTotal(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + lineTotal(line), 0);
}

// How many portions, of all dishes together.
export function cartCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function sameCart(a: Cart, b: Cart): boolean {
  const ids = Object.keys(a);
  return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id]);
}

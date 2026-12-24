import { useState } from "react";
import {
  cartCount,
  cartLines,
  cartTotal,
  sameCart,
  setQuantity,
  type Cart,
  type CartDish,
} from "@/core/cart";

// What the client chose so far. The rules are in core/cart.ts.
export function useCart(dishes: readonly CartDish[]) {
  const [cart, setCart] = useState<Cart>({});
  const lines = cartLines(cart, dishes);

  return {
    lines,
    count: cartCount(lines),
    total: cartTotal(lines),
    quantityOf: (dishId: string) => cart[dishId] ?? 0,
    setQuantity: (dish: CartDish, quantity: number) =>
      setCart((c) => setQuantity(c, dish, quantity)),
    // After an order: empties the cart only if it is still the cart that was
    // ordered. A cart changed meanwhile is kept.
    emptyIfStill: (sent: Cart) => setCart((c) => (sameCart(c, sent) ? {} : c)),
  };
}

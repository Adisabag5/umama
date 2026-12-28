import { useSyncExternalStore } from "react";
import { cartOnServer, onCartChange, saveCart, savedCart } from "@/browser/saved-cart";
import {
  availableCart,
  cartCount,
  cartLines,
  cartTotal,
  sameCart,
  setQuantity,
  type Cart,
  type CartDish,
} from "@/core/cart";

// What the client chose so far from this menu, as far as it can still be
// ordered. The rules are in core/cart.ts; the choice is kept in this tab
// (browser/saved-cart.ts).
export function useCart(menuId: string, dishes: readonly CartDish[]) {
  const saved = useSyncExternalStore(onCartChange, () => savedCart(menuId), cartOnServer);
  const cart = availableCart(saved, dishes);
  const lines = cartLines(cart, dishes);

  return {
    lines,
    count: cartCount(lines),
    total: cartTotal(lines),
    quantityOf: (dishId: string) => cart[dishId] ?? 0,
    setQuantity: (dish: CartDish, quantity: number) =>
      saveCart(menuId, setQuantity(savedCart(menuId), dish, quantity)),
    // After an order: empties the cart only if it is still the cart that was
    // ordered. A cart changed meanwhile is kept.
    emptyIfStill: (sent: Cart) => {
      if (sameCart(availableCart(savedCart(menuId), dishes), sent)) saveCart(menuId, {});
    },
  };
}

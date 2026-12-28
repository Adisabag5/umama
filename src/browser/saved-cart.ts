import "client-only";
import { z } from "zod";
import type { Cart } from "@/core/cart";

// The cart, kept for this browser tab, so reloading the page or switching
// language doesn't empty it. It belongs to one menu: next week's starts empty.
// Where storage is blocked it lasts until the page is left.
const KEY = "umama.cart";
const savedSchema = z.object({
  menuId: z.string(),
  cart: z.record(z.string(), z.number().int().positive()),
});
const EMPTY: Cart = {};

let inMemory: { menuId: string; cart: Cart } | null = null;
const listeners = new Set<() => void>();

// The same object until the cart changes, as useSyncExternalStore needs.
export function savedCart(menuId: string): Cart {
  inMemory ??= read();
  return inMemory?.menuId === menuId ? inMemory.cart : EMPTY;
}

// The page is built on the server without a cart.
export const cartOnServer = (): Cart => EMPTY;

export function saveCart(menuId: string, cart: Cart): void {
  inMemory = { menuId, cart };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(inMemory));
  } catch {
    // Storage is blocked or full: inMemory is enough for this page.
  }
  listeners.forEach((changed) => changed());
}

export function onCartChange(changed: () => void): () => void {
  listeners.add(changed);
  return () => listeners.delete(changed);
}

// Anything unreadable counts as no cart.
function read() {
  try {
    const saved = savedSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? "null"));
    return saved.success ? saved.data : null;
  } catch {
    return null;
  }
}

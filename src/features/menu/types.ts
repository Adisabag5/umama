import type { CartLine } from "@/core/cart";

// What the order sheet and its form need to know about the open order.
export type OrderToPlace = {
  requestId: string; // the same for every retry of this order
  menuId: string;
  pickupSlots: string[];
  lines: CartLine[];
  total: number; // agorot, for display: the server prices the order
};

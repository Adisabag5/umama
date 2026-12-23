import { useActionState } from "react";
import { useFormDraft } from "@/components/ui/form/use-form-draft";
import type { Cart, CartLine } from "@/core/cart";
import { orderNotReady, submittedCart, type PlacedOrder } from "@/core/schemas/place-order";
import { placeOrder, type PlaceOrderResult } from "@/features/menu/actions";

export type OrderToPlace = {
  requestId: string; // the same for every retry of this order
  menuId: string;
  pickupSlots: string[];
  lines: CartLine[];
  total: number; // agorot, for display: the server prices the order
};

// The order form's values and sending. A <form action> with useActionState
// (U-12): while it sends, it can't be sent again or closed, so the answer
// always lands here.
export function useOrderForm(
  order: OrderToPlace,
  onPlaced: (placed: PlacedOrder, sent: Cart) => void,
) {
  const { field } = useFormDraft({
    name: "",
    phone: "",
    // The only pickup time is chosen already.
    pickupSlot: order.pickupSlots.length === 1 ? (order.pickupSlots[0] ?? "") : "",
    notes: "",
    website: "", // trap field, see core/schemas/place-order.ts
  });

  const [result, action, pending] = useActionState(
    async (previous: PlaceOrderResult | null, form: FormData): Promise<PlaceOrderResult> => {
      const notReady = orderNotReady(form);
      if (notReady) return { ok: false, error: { code: notReady } };
      let r: PlaceOrderResult;
      try {
        r = await placeOrder(previous, form);
      } catch {
        // No answer: the order may be saved or not. Trying again is safe, the
        // same requestId is never saved twice.
        return { ok: false, error: { code: "connection_failed" } };
      }
      if (r.ok) onPlaced(r.data, submittedCart(form));
      return r;
    },
    null,
  );

  return {
    field,
    pending,
    errorCode: result && !result.ok ? result.error.code : null,
    formProps: {
      action,
      onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => {
        // Enter in a field submits too: never twice at once.
        if (pending) e.preventDefault();
      },
    },
  };
}

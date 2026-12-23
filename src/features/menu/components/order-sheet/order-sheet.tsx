import { useState } from "react";
import type { Cart } from "@/core/cart";
import type { Locale } from "@/core/locale";
import type { PlacedOrder } from "@/core/schemas/place-order";
import { OrderForm } from "@/features/menu/forms/order-form/order-form";
import type { OrderToPlace } from "@/features/menu/forms/order-form/use-order-form";
import type { Dictionary } from "@/i18n/dictionaries";
import { OrderConfirmation } from "./order-confirmation";
import { Sheet } from "./sheet";

type Props = {
  order: OrderToPlace;
  lang: Locale;
  t: Dictionary["order"];
  onClose: () => void;
  // The order is saved: `sent` is the cart it was placed with.
  onPlaced: (sent: Cart) => void;
};

// The order over the whole screen: the form, then its confirmation.
export function OrderSheet({ order, lang, t, onClose, onPlaced }: Props) {
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  function handlePlaced(result: PlacedOrder, sent: Cart) {
    setPlaced(result);
    onPlaced(sent);
  }

  return (
    <Sheet>
      {placed ? (
        <OrderConfirmation placed={placed} lang={lang} t={t} onClose={onClose} />
      ) : (
        <OrderForm order={order} lang={lang} t={t} onClose={onClose} onPlaced={handlePlaced} />
      )}
    </Sheet>
  );
}

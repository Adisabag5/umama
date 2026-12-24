import type { Locale } from "@/core/locale";
import type { OrderToPlace } from "@/features/menu/types";

// What is sent with the form but not typed: the order's ids and its dishes.
// Each dish is a pair, `dish` and `quantity` (see placeOrderFields).
export function OrderHiddenFields({ order, lang }: { order: OrderToPlace; lang: Locale }) {
  return (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="requestId" value={order.requestId} />
      <input type="hidden" name="menuId" value={order.menuId} />
      {order.lines.map((line) => (
        <span key={line.dishId} hidden>
          <input type="hidden" name="dish" value={line.dishId} />
          <input type="hidden" name="quantity" value={line.quantity} />
        </span>
      ))}
    </>
  );
}

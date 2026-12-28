import type { Locale } from "@/core/locale";
import type { OrderToPlace } from "@/features/menu/types";

// What is sent with the form but not typed: the order's ids, its dishes and the
// total on screen.
// Each dish is a pair, `dish` and `quantity` (see placeOrderFields).
export function OrderHiddenFields({ order, lang }: { order: OrderToPlace; lang: Locale }) {
  return (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="requestId" value={order.requestId} />
      <input type="hidden" name="menuId" value={order.menuId} />
      <input type="hidden" name="expectedTotal" value={order.total} />
      {order.lines.map((line) => (
        <span key={line.dishId} hidden>
          <input type="hidden" name="dish" value={line.dishId} />
          <input type="hidden" name="quantity" value={line.quantity} />
        </span>
      ))}
    </>
  );
}

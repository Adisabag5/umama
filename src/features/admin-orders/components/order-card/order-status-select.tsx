import { useId } from "react";
import type { OrderStatus } from "@/core/db-types";
import { ORDER_STATUSES } from "@/core/menu";
import { useOrderStatus } from "@/features/admin-orders/hooks/use-order-status";
import { orderStatusLabel } from "@/i18n/admin-he";

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const order = useOrderStatus(orderId, status);
  const errorId = useId();

  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="sr-only">סטטוס</span>
      <select
        value={order.status}
        disabled={order.pending}
        aria-invalid={order.error ? true : undefined}
        aria-describedby={order.error ? errorId : undefined}
        onChange={(e) => order.change(e.target.value as OrderStatus)}
        className="rounded-lg border border-line bg-surface px-2 py-1"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {orderStatusLabel[s]}
          </option>
        ))}
      </select>
      {order.error && (
        <span id={errorId} role="status" className="max-w-xs text-xs text-accent-soft-ink">
          {order.error}
        </span>
      )}
    </label>
  );
}

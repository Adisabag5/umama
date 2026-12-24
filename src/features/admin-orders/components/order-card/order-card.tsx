import { card } from "@/components/ui/admin-classes";
import type { AdminOrder } from "@/core/admin-views";
import { formatPrice } from "@/core/format";
import { orderStatusLabel } from "@/i18n/admin-he";
import { OrderContact } from "./order-contact";
import { OrderStatusSelect } from "./order-status-select";

// One order: who, when, what and how much.
export function OrderCard({ order }: { order: AdminOrder }) {
  return (
    <li className={`${card} ${order.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            #{order.number} · {order.client_name}
          </p>
          <OrderContact phone={order.clients.phone} pickupSlot={order.pickup_slot} />
        </div>
        <OrderStatusSelect orderId={order.id} status={order.status} />
      </div>
      <ul className="mt-3 text-sm">
        {order.order_items.map((item) => (
          <li key={item.dish_id}>
            {item.quantity} × {item.dish_name_he}
          </li>
        ))}
      </ul>
      {order.client_notes && (
        <p className="mt-2 rounded-lg bg-surface-soft px-3 py-1.5 text-sm">
          הערות: {order.client_notes}
        </p>
      )}
      <p className="mt-2 flex justify-between text-sm">
        <span className="text-ink-muted">{orderStatusLabel[order.status]}</span>
        <span className="font-bold">{formatPrice(order.total_agorot, "he")}</span>
      </p>
    </li>
  );
}

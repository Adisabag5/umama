import type { QueryClient } from "@tanstack/react-query";
import { adminKeys } from "@/core/admin-queries";
import type { AdminOrdersPage } from "@/core/admin-views";
import type { OrderStatus } from "@/core/db-types";

// Writes a saved status into every kept orders page that has the order, so the
// status, the totals and "what to cook" all follow it.
export function keepOrderStatus(client: QueryClient, orderId: string, status: OrderStatus) {
  client.setQueriesData<AdminOrdersPage>(
    { queryKey: adminKeys.allOrders },
    (page) =>
      page && {
        ...page,
        orders: page.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      },
  );
}

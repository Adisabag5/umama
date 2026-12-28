import { useQuery } from "@tanstack/react-query";
import { fetchOrdersPage } from "@/browser/admin-api";
import { adminKeys, ORDERS_STALE_MS } from "@/core/admin-queries";

// One Friday's orders, read again every minute while the page is on screen, so
// new ones appear by themselves. `menuId` null: the nearest Friday, chosen by the server.
export function useOrdersPage(menuId: string | null) {
  return useQuery({
    queryKey: adminKeys.orders(menuId),
    queryFn: ({ signal }) => fetchOrdersPage(menuId, signal),
    staleTime: ORDERS_STALE_MS,
    refetchInterval: ORDERS_STALE_MS, // not while the tab is hidden
  });
}

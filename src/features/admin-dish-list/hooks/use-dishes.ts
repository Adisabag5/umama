import { useQuery } from "@tanstack/react-query";
import { fetchDishes } from "@/browser/admin-api";
import { adminKeys, DISHES_STALE_MS } from "@/core/admin-queries";

export function useDishes() {
  return useQuery({
    queryKey: adminKeys.dishes,
    queryFn: ({ signal }) => fetchDishes(signal),
    staleTime: DISHES_STALE_MS,
  });
}

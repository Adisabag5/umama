import { useQuery } from "@tanstack/react-query";
import { fetchMenusPage } from "@/browser/admin-api";
import { adminKeys, MENUS_STALE_MS } from "@/core/admin-queries";

export function useMenusPage() {
  return useQuery({
    queryKey: adminKeys.menus,
    queryFn: ({ signal }) => fetchMenusPage(signal),
    staleTime: MENUS_STALE_MS,
  });
}

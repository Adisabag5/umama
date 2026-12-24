import { skipToken, useQuery } from "@tanstack/react-query";
import { fetchDish } from "@/browser/admin-api";
import { adminKeys, EDITOR_KEPT_MS } from "@/core/admin-queries";

// What the form starts from; null: no such dish. `id` null: a new dish, with
// nothing to load. Never refreshed under a form being filled in (staleTime);
// loaded again when opened later than EDITOR_KEPT_MS after leaving it (gcTime).
export function useDish(id: string | null) {
  return useQuery({
    queryKey: adminKeys.dishEditor(id ?? "new"),
    queryFn: id === null ? skipToken : ({ signal }) => fetchDish(id, signal),
    staleTime: Infinity,
    gcTime: EDITOR_KEPT_MS,
  });
}

import { useQuery } from "@tanstack/react-query";
import { fetchMenuForEditor } from "@/browser/admin-api";
import { adminKeys, EDITOR_KEPT_MS } from "@/core/admin-queries";

// What the editor starts from; null: no such menu. Never refreshed under a
// form being filled in (staleTime); loaded again when opened later than
// EDITOR_KEPT_MS after leaving it (gcTime).
export function useMenu(id: string) {
  return useQuery({
    queryKey: adminKeys.menuEditor(id),
    queryFn: ({ signal }) => fetchMenuForEditor(id, signal),
    staleTime: Infinity,
    gcTime: EDITOR_KEPT_MS,
  });
}

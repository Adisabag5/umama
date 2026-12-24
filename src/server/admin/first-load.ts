import "server-only";
import { dehydrate, noop, QueryClient } from "@tanstack/react-query";
import { adminKeys } from "@/core/admin-queries";
import { listDishes } from "./dishes/queries";
import { getMenusPage } from "./menus/queries";
import { getOrdersPage } from "./orders";
import type { AdminSupabase } from "./session";

// The three sections, read together for the first load and handed to the
// browser's cache. pickedMenuId: the Friday in the address, if any. A read that
// fails is left out, and the browser asks for it itself.
export async function readFirstLoad(supabase: AdminSupabase, pickedMenuId: string | null) {
  const client = new QueryClient();
  await Promise.all([
    client
      .query({
        queryKey: adminKeys.orders(pickedMenuId),
        queryFn: () => getOrdersPage(supabase, pickedMenuId),
      })
      .catch(noop),
    client.query({ queryKey: adminKeys.menus, queryFn: () => getMenusPage(supabase) }).catch(noop),
    client.query({ queryKey: adminKeys.dishes, queryFn: () => listDishes(supabase) }).catch(noop),
  ]);
  return dehydrate(client);
}

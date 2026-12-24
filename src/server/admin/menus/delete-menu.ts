import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { MenuError } from "@/core/schemas/admin-menu";
import { orFail } from "@/server/admin/or-fail";
import type { AdminSupabase } from "@/server/admin/session";
import { countOrders, deleteMenuRow } from "./queries";

type Deleted = ActionResult<null, MenuError>;

// Only a menu nobody ordered from can be deleted.
export function deleteMenu(supabase: AdminSupabase, menuId: string): Promise<Deleted> {
  return orFail("delete_failed", async (): Promise<Deleted> => {
    if ((await countOrders(supabase, menuId)) > 0) return fail("menu_has_orders");
    await deleteMenuRow(supabase, menuId, "deleteMenu");
    return ok(null);
  });
}

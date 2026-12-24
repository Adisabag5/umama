import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import { canDeleteMenu } from "@/core/menu-rules";
import type { MenuError } from "@/core/schemas/admin-menu";
import { orFail } from "@/server/admin/or-fail";
import type { AdminSupabase } from "@/server/admin/session";
import { countOrders, deleteMenuRow } from "./queries";

type Deleted = ActionResult<null, MenuError>;

// Deletes a menu, if it may be deleted: the orders are counted here again.
export function deleteMenu(supabase: AdminSupabase, menuId: string): Promise<Deleted> {
  return orFail("delete_failed", async (): Promise<Deleted> => {
    const orderCount = await countOrders(supabase, menuId);
    if (!canDeleteMenu(orderCount)) return fail("menu_has_orders");
    await deleteMenuRow(supabase, menuId, "deleteMenu");
    return ok(null);
  });
}

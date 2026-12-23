import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { AdminMenuChoice, AdminOrder, AdminOrdersPage } from "@/core/admin-views";
import type { OrderStatus } from "@/core/db-types";
import { israelToday } from "@/core/kitchen-time";
import { pickOrdersMenu } from "@/core/order-summary";
import type { OrderStatusError } from "@/core/schemas/admin-order";
import { logFailure } from "@/server/log";
import { rowsOf } from "@/server/supabase/read";
import type { AdminSupabase } from "./session";

// Every menu, newest first, for the Friday picker on the orders page.
export async function listMenuChoices(supabase: AdminSupabase): Promise<AdminMenuChoice[]> {
  return rowsOf(
    "listMenuChoices",
    await supabase
      .from("menus")
      .select("id, friday_date, status")
      .order("friday_date", { ascending: false })
      .returns<AdminMenuChoice[]>(),
  );
}

// One Friday's orders with the client and the dishes, by order number.
export async function listOrders(supabase: AdminSupabase, menuId: string): Promise<AdminOrder[]> {
  return rowsOf(
    "listOrders",
    await supabase
      .from("orders")
      .select(
        "id, number, client_name, pickup_slot, client_notes, status, total_agorot, " +
          "clients(phone, notes), order_items(dish_id, dish_name_he, quantity)",
      )
      .eq("menu_id", menuId)
      .order("number", { ascending: true })
      .returns<AdminOrder[]>(),
  );
}

// The orders page: one Friday's orders. The Friday is the nearest upcoming menu
// unless `pickedMenuId` (?menu= in the address) names another.
export async function getOrdersPage(
  supabase: AdminSupabase,
  pickedMenuId: string | null,
): Promise<AdminOrdersPage> {
  const menus = await listMenuChoices(supabase);
  const menu = pickOrdersMenu(menus, pickedMenuId ?? undefined, israelToday());
  if (!menu) return { menus, menuId: null, orders: [] };
  return { menus, menuId: menu.id, orders: await listOrders(supabase, menu.id) };
}

// Restoring a cancelled order is checked against the portion limits by the
// database itself (supabase/migrations/0004), atomically with new orders.
export async function setOrderStatus(
  supabase: AdminSupabase,
  orderId: string,
  status: OrderStatus,
): Promise<ActionResult<null, OrderStatusError>> {
  const { data, error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .select("id")
    .returns<{ id: string }[]>();
  if (error) {
    if (error.message === "sold_out") return fail("sold_out");
    logFailure("setOrderStatus", error);
    return fail("save_failed");
  }
  if (data?.length !== 1) return fail("not_found");
  return ok(null);
}

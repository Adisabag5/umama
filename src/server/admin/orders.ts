import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { AdminMenuChoice, AdminOrder } from "@/core/admin-views";
import type { OrderStatus } from "@/core/db-types";
import type { OrderStatusError } from "@/core/schemas/admin-order";
import { requireAdmin, type AdminSupabase } from "./session";

// Every menu, newest first, for the Friday picker on the orders page.
export async function listMenuChoices(): Promise<AdminMenuChoice[]> {
  const supabase = await requireAdmin();
  const { data } = await supabase
    .from("menus")
    .select("id, friday_date, status")
    .order("friday_date", { ascending: false })
    .returns<AdminMenuChoice[]>();
  return data ?? [];
}

// One Friday's orders with the client and the dishes, by order number.
export async function listOrders(menuId: string): Promise<AdminOrder[]> {
  const supabase = await requireAdmin();
  const { data } = await supabase
    .from("orders")
    .select("*, clients(name, phone, notes), order_items(dish_id, dish_name_he, quantity)")
    .eq("menu_id", menuId)
    .order("number", { ascending: true })
    .returns<AdminOrder[]>();
  return data ?? [];
}

export async function setOrderStatus(
  supabase: AdminSupabase,
  orderId: string,
  status: OrderStatus,
): Promise<ActionResult<null, OrderStatusError>> {
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) {
    console.error("setOrderStatus:", error.message);
    return fail("save_failed");
  }
  return ok(null);
}

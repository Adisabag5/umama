import "server-only";
import type {
  AdminEditorDishRow,
  AdminEditorItem,
  AdminEditorMenu,
  AdminMenuForEditor,
  AdminMenuListItem,
  AdminMenusPage,
} from "@/core/admin-views";
import { israelToday, suggestFriday } from "@/core/kitchen-time";
import type { MenuDish, NewMenu, PreviousMenu } from "@/core/new-menu";
import type { MenuFormData } from "@/core/schemas/admin-menu";
import type { AdminSupabase } from "@/server/admin/session";
import { countOf, oneRow, rowOrNull, rowsOf, succeed } from "@/server/supabase/read";

// The database jobs behind the menu screens. Each one throws DatabaseError when
// the database fails; what that means is decided by the operation calling it.

const MENUS_LISTED = 20;

// The latest menus, newest first, with how many dishes and orders each has.
export async function listMenus(supabase: AdminSupabase): Promise<AdminMenuListItem[]> {
  return rowsOf(
    "listMenus",
    await supabase
      .from("menus")
      .select("id, friday_date, order_deadline, status, menu_items(count), orders(count)")
      .order("friday_date", { ascending: false })
      .limit(MENUS_LISTED)
      .returns<AdminMenuListItem[]>(),
  );
}

// The menus page: the menus, and the Friday a new one would most likely be for.
export async function getMenusPage(supabase: AdminSupabase): Promise<AdminMenusPage> {
  const menus = await listMenus(supabase);
  const suggestedFriday = suggestFriday(israelToday(), new Set(menus.map((m) => m.friday_date)));
  return { menus, suggestedFriday };
}

// Everything the menu editor needs. Null when there is no such menu. If any
// part fails to load it throws: an editor missing its dishes would delete
// them on the next save (U-02).
export async function getMenuForEditor(
  supabase: AdminSupabase,
  menuId: string,
): Promise<AdminMenuForEditor | null> {
  const op = "getMenuForEditor";
  const [menuResult, itemsResult, dishesResult, ordersResult] = await Promise.all([
    supabase
      .from("menus")
      .select("id, friday_date, order_deadline, pickup_slots, status")
      .eq("id", menuId)
      .maybeSingle<AdminEditorMenu>(),
    supabase
      .from("menu_items")
      .select("dish_id, price_agorot, portion_limit, sort_order")
      .eq("menu_id", menuId)
      .returns<AdminEditorItem[]>(),
    supabase
      .from("dishes")
      .select("id, category, name_he, price_agorot, active, sort_order")
      .order("sort_order")
      .returns<AdminEditorDishRow[]>(),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("menu_id", menuId),
  ]);
  const menu = rowOrNull(op, menuResult);
  const items = rowsOf(op, itemsResult);
  const dishes = rowsOf(op, dishesResult);
  const orderCount = countOf(op, ordersResult);
  if (!menu) return null;
  return { menu, items, dishes, orderCount };
}

export async function findLatestMenu(supabase: AdminSupabase): Promise<PreviousMenu | null> {
  return rowOrNull(
    "findLatestMenu",
    await supabase
      .from("menus")
      .select("id, pickup_slots")
      .order("friday_date", { ascending: false })
      .limit(1)
      .maybeSingle<PreviousMenu>(),
  );
}

// A menu's dishes, without the ones hidden since.
export async function listActiveMenuDishes(
  supabase: AdminSupabase,
  menuId: string,
): Promise<MenuDish[]> {
  const rows = rowsOf(
    "listActiveMenuDishes",
    await supabase
      .from("menu_items")
      .select("dish_id, price_agorot, portion_limit, sort_order, dishes!inner(active)")
      .eq("menu_id", menuId)
      .eq("dishes.active", true)
      .returns<(MenuDish & { dishes: unknown })[]>(),
  );
  return rows.map(({ dish_id, price_agorot, portion_limit, sort_order }) => ({
    dish_id,
    price_agorot,
    portion_limit,
    sort_order,
  }));
}

const DUPLICATE = "23505"; // Postgres: unique_violation

// The new menu's id, or null when that Friday already has a menu.
export async function insertMenu(supabase: AdminSupabase, menu: NewMenu): Promise<string | null> {
  const result = await supabase.from("menus").insert(menu).select("id").single<{ id: string }>();
  if (result.error?.code === DUPLICATE) return null;
  return oneRow("insertMenu", result).id;
}

// False when there is no such menu.
export async function updateMenu(
  supabase: AdminSupabase,
  menuId: string,
  { order_deadline, pickup_slots, status }: Omit<MenuFormData, "dishes">,
): Promise<boolean> {
  const updated = rowsOf(
    "updateMenu",
    await supabase
      .from("menus")
      .update({ order_deadline, pickup_slots, status })
      .eq("id", menuId)
      .select("id")
      .returns<{ id: string }[]>(),
  );
  return updated.length === 1;
}

// `operation` is what the log says when it fails.
export async function deleteMenuRow(
  supabase: AdminSupabase,
  menuId: string,
  operation: "deleteMenu" | "createMenu.undo",
): Promise<void> {
  succeed(operation, await supabase.from("menus").delete().eq("id", menuId));
}

export async function countOrders(supabase: AdminSupabase, menuId: string): Promise<number> {
  return countOf(
    "countOrders",
    await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("menu_id", menuId),
  );
}

export async function insertMenuDishes(
  supabase: AdminSupabase,
  menuId: string,
  dishes: readonly MenuDish[],
): Promise<void> {
  if (dishes.length === 0) return;
  const rows = dishes.map((dish) => ({ ...dish, menu_id: menuId }));
  succeed("insertMenuDishes", await supabase.from("menu_items").insert(rows));
}

// Adds these dishes to the menu, or updates the ones already on it.
export async function upsertMenuDishes(
  supabase: AdminSupabase,
  menuId: string,
  dishes: readonly MenuDish[],
): Promise<void> {
  if (dishes.length === 0) return;
  const rows = dishes.map((dish) => ({ ...dish, menu_id: menuId }));
  succeed(
    "upsertMenuDishes",
    await supabase.from("menu_items").upsert(rows, { onConflict: "menu_id,dish_id" }),
  );
}

// Takes every other dish off the menu.
export async function deleteOtherMenuDishes(
  supabase: AdminSupabase,
  menuId: string,
  keep: readonly MenuDish[],
): Promise<void> {
  const onMenu = supabase.from("menu_items").delete().eq("menu_id", menuId);
  const keepIds = keep.map((dish) => dish.dish_id).join(",");
  succeed(
    "deleteOtherMenuDishes",
    await (keepIds ? onMenu.not("dish_id", "in", `(${keepIds})`) : onMenu),
  );
}

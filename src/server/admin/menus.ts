import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type {
  AdminEditorDishRow,
  AdminEditorItem,
  AdminEditorMenu,
  AdminMenuForEditor,
  AdminMenuListItem,
  AdminMenusPage,
} from "@/core/admin-views";
import type { MenuItemRow } from "@/core/db-types";
import { addDays, israelLocalToIso, israelToday, suggestFriday } from "@/core/kitchen-time";
import { DEFAULT_PICKUP_SLOTS } from "@/core/menu";
import type { MenuError, MenuFormData, NewMenuData } from "@/core/schemas/admin-menu";
import { logFailure } from "@/server/log";
import { countOf, rowOrNull, rowsOf } from "@/server/supabase/read";
import type { AdminSupabase } from "./session";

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

// A new Friday menu, as a hidden draft. Orders close Wednesday 22:00 by
// default. With "copy" on, it starts with the dishes, week prices and limits
// of the latest menu.
//
// Not one transaction (CLAUDE.md, DA-10): the menu and its copied dishes are
// two writes. Everything that can fail before the menu exists is checked
// first (U-05); if the dishes then fail to copy, the new menu is deleted
// again. Only if that undo fails too does the menu stay, without dishes, and
// the result says so (dishesCopied: false) so the editor can tell Adi.
export async function createMenu(
  supabase: AdminSupabase,
  input: NewMenuData,
): Promise<ActionResult<{ id: string; dishesCopied: boolean }, MenuError>> {
  const friday = input.friday_date;
  if (friday < israelToday()) return fail("date_passed", { friday_date: ["date_passed"] });

  const { data: latest, error: latestError } = await supabase
    .from("menus")
    .select("id, pickup_slots")
    .order("friday_date", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string; pickup_slots: string[] }>();
  // Without the latest menu we'd silently use default pickup times and copy
  // nothing (U-02): stop instead.
  if (latestError) {
    logFailure("createMenu.latest", latestError);
    return fail("save_failed");
  }

  // The dishes to copy, read before anything is created: a failed read is
  // not an empty menu.
  let toCopy: Pick<MenuItemRow, "dish_id" | "price_agorot" | "portion_limit" | "sort_order">[] = [];
  if (input.copy && latest) {
    const { data: items, error: itemsError } = await supabase
      .from("menu_items")
      .select("dish_id, price_agorot, portion_limit, sort_order, dishes!inner(active)")
      .eq("menu_id", latest.id)
      .eq("dishes.active", true)
      .returns<(AdminEditorItem & { dishes: unknown })[]>();
    if (itemsError || !items) {
      logFailure("createMenu.copySource", itemsError, itemsError ? undefined : "no_data");
      return fail("save_failed");
    }
    toCopy = items.map(({ dish_id, price_agorot, portion_limit, sort_order }) => ({
      dish_id,
      price_agorot,
      portion_limit,
      sort_order,
    }));
  }

  const { data: menu, error } = await supabase
    .from("menus")
    .insert({
      friday_date: friday,
      order_deadline: israelLocalToIso(`${addDays(friday, -2)}T22:00`),
      pickup_slots: latest?.pickup_slots?.length ? latest.pickup_slots : DEFAULT_PICKUP_SLOTS,
      status: "draft",
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !menu) {
    if (error?.code === "23505") return fail("menu_exists", { friday_date: ["menu_exists"] });
    logFailure("createMenu", error, error ? undefined : "no_data");
    return fail("save_failed");
  }

  if (toCopy.length) {
    const { error: copyError } = await supabase
      .from("menu_items")
      .insert(toCopy.map((item) => ({ ...item, menu_id: menu.id })));
    if (copyError) {
      logFailure("createMenu.copy", copyError);
      // Undo: the new draft has no orders and no dishes yet.
      const { error: undoError } = await supabase.from("menus").delete().eq("id", menu.id);
      if (!undoError) return fail("copy_failed");
      logFailure("createMenu.undo", undoError);
      return ok({ id: menu.id, dishesCopied: false });
    }
  }
  return ok({ id: menu.id, dishesCopied: true });
}

// Saves the whole menu form: deadline, pickup times, status and dishes.
//
// Not one transaction (CLAUDE.md, DA-10): the menu row, then its dishes.
// The chosen dishes are saved before the dropped ones are removed, so a
// failure part-way never leaves fewer dishes than either version had. When
// the menu row saved but its dishes didn't, the result is items_not_saved —
// the caller must still refresh the caches, because the saved part is live
// (U-06).
export async function saveMenu(
  supabase: AdminSupabase,
  menuId: string,
  input: MenuFormData,
): Promise<ActionResult<null, MenuError>> {
  const items: MenuItemRow[] = input.dishes.map((d, index) => ({
    menu_id: menuId,
    dish_id: d.dish_id,
    price_agorot: d.price_agorot,
    portion_limit: d.portion_limit,
    sort_order: index,
  }));

  const { data: updated, error: menuError } = await supabase
    .from("menus")
    .update({
      order_deadline: input.order_deadline,
      pickup_slots: input.pickup_slots,
      status: input.status,
    })
    .eq("id", menuId)
    .select("id")
    .returns<{ id: string }[]>();
  if (menuError) {
    logFailure("saveMenu", menuError);
    return fail("save_failed");
  }
  if (updated?.length !== 1) return fail("bad_menu");

  if (items.length) {
    const { error: upsertError } = await supabase
      .from("menu_items")
      .upsert(items, { onConflict: "menu_id,dish_id" });
    if (upsertError) {
      logFailure("saveMenu.items", upsertError);
      return fail("items_not_saved");
    }
  }

  // Then the dishes taken off the menu.
  const keep = items.map((i) => i.dish_id);
  let remove = supabase.from("menu_items").delete().eq("menu_id", menuId);
  if (keep.length) remove = remove.not("dish_id", "in", `(${keep.join(",")})`);
  const { error: removeError } = await remove;
  if (removeError) {
    logFailure("saveMenu.remove", removeError);
    return fail("items_not_saved");
  }
  return ok(null);
}

// Only a menu nobody ordered from can be deleted.
export async function deleteMenu(
  supabase: AdminSupabase,
  menuId: string,
): Promise<ActionResult<null, MenuError>> {
  const { count, error: countError } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId);
  // A failed count is not zero (U-02).
  if (countError || typeof count !== "number") {
    logFailure("deleteMenu.count", countError, countError ? undefined : "no_data");
    return fail("delete_failed");
  }
  if (count > 0) return fail("menu_has_orders");
  const { error } = await supabase.from("menus").delete().eq("id", menuId);
  if (error) {
    logFailure("deleteMenu", error);
    return fail("delete_failed");
  }
  return ok(null);
}

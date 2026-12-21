import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { AdminEditorDishRow, AdminMenuForEditor, AdminMenuListItem } from "@/core/admin-views";
import type { MenuItemRow, MenuRow } from "@/core/db-types";
import { addDays, israelLocalToIso, israelToday } from "@/core/kitchen-time";
import { DEFAULT_PICKUP_SLOTS } from "@/core/menu";
import type { MenuError, MenuFormData, NewMenuData } from "@/core/schemas/admin-menu";
import { requireAdmin } from "./session";

const MENUS_LISTED = 20;

// The latest menus, newest first, with how many dishes and orders each has.
export async function listMenus(): Promise<AdminMenuListItem[]> {
  const supabase = await requireAdmin();
  const { data } = await supabase
    .from("menus")
    .select("id, friday_date, order_deadline, status, menu_items(count), orders(count)")
    .order("friday_date", { ascending: false })
    .limit(MENUS_LISTED)
    .returns<AdminMenuListItem[]>();
  return data ?? [];
}

// Everything the menu editor needs. Null when there is no such menu.
export async function getMenuForEditor(menuId: string): Promise<AdminMenuForEditor | null> {
  const supabase = await requireAdmin();
  const [{ data: menu }, { data: items }, { data: dishes }, { count: orders }] = await Promise.all([
    supabase.from("menus").select("*").eq("id", menuId).maybeSingle<MenuRow>(),
    supabase.from("menu_items").select("*").eq("menu_id", menuId).returns<MenuItemRow[]>(),
    supabase
      .from("dishes")
      .select("id, category, name_he, price_agorot, active, sort_order")
      .order("sort_order")
      .returns<AdminEditorDishRow[]>(),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("menu_id", menuId),
  ]);
  if (!menu) return null;
  return { menu, items: items ?? [], dishes: dishes ?? [], orderCount: orders ?? 0 };
}

// A new Friday menu, as a hidden draft. Orders close Wednesday 22:00 by
// default. With "copy" on, it starts with the dishes, week prices and limits
// of the latest menu. Returns the new menu's id.
export async function createMenu(
  input: NewMenuData,
): Promise<ActionResult<{ id: string }, MenuError>> {
  const supabase = await requireAdmin();
  const friday = input.friday_date;
  if (friday < israelToday()) return fail("date_passed");

  const { data: latest } = await supabase
    .from("menus")
    .select("id, pickup_slots")
    .order("friday_date", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string; pickup_slots: string[] }>();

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
    if (error?.code === "23505") return fail("menu_exists");
    console.error("createMenu:", error?.message);
    return fail("save_failed");
  }

  if (input.copy && latest) {
    const { data: items } = await supabase
      .from("menu_items")
      .select("dish_id, price_agorot, portion_limit, sort_order, dishes!inner(active)")
      .eq("menu_id", latest.id)
      .eq("dishes.active", true)
      .returns<(MenuItemRow & { dishes: unknown })[]>();
    if (items?.length) {
      await supabase.from("menu_items").insert(
        items.map(({ dish_id, price_agorot, portion_limit, sort_order }) => ({
          menu_id: menu.id,
          dish_id,
          price_agorot,
          portion_limit,
          sort_order,
        })),
      );
    }
  }
  return ok({ id: menu.id });
}

// Saves the whole menu form: deadline, pickup times, status and dishes.
export async function saveMenu(
  menuId: string,
  input: MenuFormData,
): Promise<ActionResult<null, MenuError>> {
  const supabase = await requireAdmin();
  const items: MenuItemRow[] = input.dishes.map((d, index) => ({
    menu_id: menuId,
    dish_id: d.dish_id,
    price_agorot: d.price_agorot,
    portion_limit: d.portion_limit,
    sort_order: index,
  }));

  const { error: menuError } = await supabase
    .from("menus")
    .update({
      order_deadline: input.order_deadline,
      pickup_slots: input.pickup_slots,
      status: input.status,
    })
    .eq("id", menuId);
  if (menuError) {
    console.error("saveMenu:", menuError.message);
    return fail("save_failed");
  }

  // Dishes taken off the menu, then the chosen ones added or updated.
  const keep = items.map((i) => i.dish_id);
  let remove = supabase.from("menu_items").delete().eq("menu_id", menuId);
  if (keep.length) remove = remove.not("dish_id", "in", `(${keep.join(",")})`);
  const { error: removeError } = await remove;
  const { error: upsertError } = items.length
    ? await supabase.from("menu_items").upsert(items, { onConflict: "menu_id,dish_id" })
    : { error: null };
  if (removeError || upsertError) {
    console.error("saveMenu items:", (removeError ?? upsertError)?.message);
    return fail("items_not_saved");
  }
  return ok(null);
}

// Only a menu nobody ordered from can be deleted.
export async function deleteMenu(menuId: string): Promise<ActionResult<null, MenuError>> {
  const supabase = await requireAdmin();
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId);
  if (count) return fail("menu_has_orders");
  const { error } = await supabase.from("menus").delete().eq("id", menuId);
  if (error) {
    console.error("deleteMenu:", error.message);
    return fail("delete_failed");
  }
  return ok(null);
}

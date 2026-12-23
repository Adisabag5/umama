import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { DishRow, MenuItemRow, MenuRow } from "@/core/db-types";
import { israelToday } from "@/core/kitchen-time";
import { DISH_CATEGORIES, pickCurrentMenu, takesOrders, type CurrentMenu } from "@/core/menu";
import { logFailure } from "@/server/log";
import { publicSupabase } from "@/server/supabase/public";
import { rowsOf } from "@/server/supabase/read";
import type { RpcResult } from "@/server/supabase/server";

// Only the columns the public page shows (U-14).
const DISH_COLUMNS =
  "id, category, name_he, name_en, note_he, note_en, description_he, description_en, " +
  "price_agorot, photo_url, sort_order";
type ItemWithDish = Pick<MenuItemRow, "price_agorot" | "sort_order"> & {
  dishes: Omit<DishRow, "active" | "created_at">;
};

// More upcoming menus than Adi ever publishes ahead.
const MAX_UPCOMING = 10;

// The menu clients see, of the published (open or closed) menus whose Friday
// is today or later: the nearest one that takes orders, so next week's shows
// as soon as this week's closes (pickCurrentMenu). Null when there is none.
// Cached for everyone and refreshed about once a minute (cacheLife
// "minutes"): the page may be up to about a minute behind, and admin saves
// and new orders refresh it at once through the "menu" tag. Portions left
// shown here are only a hint; place_order() checks the real numbers.
export async function getCurrentMenu(): Promise<CurrentMenu | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("menu");

  const now = new Date();
  const supabase = publicSupabase();

  const menus = rowsOf(
    "getCurrentMenu.menu",
    await supabase
      .from("menus")
      .select("id, friday_date, order_deadline, pickup_slots, status")
      .in("status", ["open", "closed"])
      .gte("friday_date", israelToday(now))
      .order("friday_date", { ascending: true })
      .limit(MAX_UPCOMING)
      .returns<
        Pick<MenuRow, "id" | "friday_date" | "order_deadline" | "pickup_slots" | "status">[]
      >(),
  );
  const menu = pickCurrentMenu(menus, now);
  if (!menu) return null;

  // The dishes and the portions left both need only the menu id: read them
  // at once (U-15). Inner join: an item whose dish is hidden drops out.
  // Portions left of dishes with a limit (supabase/migrations/0002): if that
  // lookup fails the menu still shows, without "sold out" marks; the order
  // itself is always checked against the limits.
  const [itemsResult, leftResult] = await Promise.all([
    supabase
      .from("menu_items")
      .select(`price_agorot, sort_order, dishes!inner(${DISH_COLUMNS})`)
      .eq("menu_id", menu.id)
      .returns<ItemWithDish[]>(),
    supabase.rpc("menu_portions_left", { p_menu_id: menu.id }) as unknown as Promise<RpcResult>,
  ]);
  const items = rowsOf("getCurrentMenu.items", itemsResult);
  const { data: left, error: leftError } = leftResult;
  if (leftError) logFailure("getCurrentMenu.portionsLeft", leftError);
  const portionsLeft = new Map<string, number>();
  for (const row of (left ?? []) as { dish_id: string; portions_left: number }[]) {
    portionsLeft.set(row.dish_id, row.portions_left);
  }

  const dishes = items
    .map((item) => ({ item, dish: item.dishes }))
    .sort(
      (a, b) =>
        DISH_CATEGORIES.indexOf(a.dish.category) - DISH_CATEGORIES.indexOf(b.dish.category) ||
        a.item.sort_order - b.item.sort_order ||
        a.dish.sort_order - b.dish.sort_order,
    )
    .map(({ item, dish }) => ({
      id: dish.id,
      category: dish.category,
      name: { he: dish.name_he, en: dish.name_en },
      note: { he: dish.note_he, en: dish.note_en },
      description: { he: dish.description_he, en: dish.description_en },
      priceAgorot: item.price_agorot ?? dish.price_agorot,
      photoUrl: dish.photo_url,
      portionsLeft: portionsLeft.get(dish.id) ?? null,
    }));

  return {
    id: menu.id,
    fridayDate: menu.friday_date,
    orderDeadline: menu.order_deadline,
    pickupSlots: menu.pickup_slots,
    ordersOpen: takesOrders(menu, now),
    dishes,
  };
}

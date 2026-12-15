import { cacheLife, cacheTag } from "next/cache";
import type { DishCategory, DishRow, MenuItemRow, MenuRow } from "./db-types";
import { publicSupabase } from "./supabase/public";

// The menu groups, in the order they appear on the page.
export const categories: readonly DishCategory[] = ["mains", "sides", "salads"];

// Adi's kitchen is in Israel: "today" and the deadline are Israel time.
export const KITCHEN_TIME_ZONE = "Asia/Jerusalem";

export type CurrentMenuDish = {
  id: string;
  category: DishCategory;
  name: { he: string; en: string };
  note: { he: string; en: string };
  description: { he: string; en: string };
  priceAgorot: number; // this week's price
  photoUrl: string | null;
};

export type CurrentMenu = {
  fridayDate: string; // YYYY-MM-DD
  orderDeadline: string; // ISO timestamp
  pickupSlots: string[];
  // Open for orders when this was loaded. The page can be up to about a minute
  // behind; the order itself is checked again on the server (Milestone 5).
  ordersOpen: boolean;
  dishes: CurrentMenuDish[];
};

type ItemWithDish = Pick<MenuItemRow, "price_agorot" | "sort_order"> & {
  dishes: DishRow;
};

// Today's date in Israel, as YYYY-MM-DD.
function todayInKitchen(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: KITCHEN_TIME_ZONE,
  }).format(now);
}

// The menu clients see: the nearest published (open or closed) menu whose
// Friday is today or later. Null when Adi hasn't published one yet.
// Cached for everyone and refreshed about once a minute.
export async function getCurrentMenu(): Promise<CurrentMenu | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("menu");

  const now = new Date();
  const supabase = publicSupabase();

  const { data: menu, error: menuError } = await supabase
    .from("menus")
    .select("id, friday_date, order_deadline, pickup_slots, status")
    .in("status", ["open", "closed"])
    .gte("friday_date", todayInKitchen(now))
    .order("friday_date", { ascending: true })
    .limit(1)
    .maybeSingle<
      Pick<
        MenuRow,
        "id" | "friday_date" | "order_deadline" | "pickup_slots" | "status"
      >
    >();
  if (menuError) throw new Error(`Loading the menu failed: ${menuError.message}`);
  if (!menu) return null;

  // Inner join: an item whose dish is hidden (inactive) drops out.
  const { data: items, error: itemsError } = await supabase
    .from("menu_items")
    .select("price_agorot, sort_order, dishes!inner(*)")
    .eq("menu_id", menu.id)
    .returns<ItemWithDish[]>();
  if (itemsError) throw new Error(`Loading the dishes failed: ${itemsError.message}`);

  const dishes = items
    .map((item) => ({ item, dish: item.dishes }))
    .sort(
      (a, b) =>
        categories.indexOf(a.dish.category) - categories.indexOf(b.dish.category) ||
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
    }));

  return {
    fridayDate: menu.friday_date,
    orderDeadline: menu.order_deadline,
    pickupSlots: menu.pickup_slots,
    ordersOpen:
      menu.status === "open" && now < new Date(menu.order_deadline),
    dishes,
  };
}

// ₪45 for 4500, ₪45.50 for 4550.
export function formatPrice(agorot: number): string {
  const shekels = agorot / 100;
  return `₪${Number.isInteger(shekels) ? shekels : shekels.toFixed(2)}`;
}

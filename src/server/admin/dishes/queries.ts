import "server-only";
import type { AdminDishForEdit, AdminDishListItem } from "@/core/admin-views";
import type { DishRow } from "@/core/db-types";
import type { AdminSupabase } from "@/server/admin/session";
import { countOf, oneRow, rowOrNull, rowsOf, succeed } from "@/server/supabase/read";

// The database jobs behind the dish screens. Each one throws DatabaseError when
// the database fails; what that means is decided by the operation calling it.

export type DishValues = Omit<DishRow, "id" | "created_at">;

export async function listDishes(supabase: AdminSupabase): Promise<AdminDishListItem[]> {
  return rowsOf(
    "listDishes",
    await supabase
      .from("dishes")
      .select("id, category, name_he, note_he, price_agorot, photo_url, active, sort_order")
      .order("sort_order")
      .order("name_he")
      .returns<AdminDishListItem[]>(),
  );
}

export async function getDish(
  supabase: AdminSupabase,
  dishId: string,
): Promise<AdminDishForEdit | null> {
  return rowOrNull(
    "getDish",
    await supabase
      .from("dishes")
      .select(
        "id, category, name_he, name_en, note_he, note_en, description_he, description_en, " +
          "price_agorot, photo_url, active, sort_order",
      )
      .eq("id", dishId)
      .maybeSingle<AdminDishForEdit>(),
  );
}

// The address of a dish's photo; null when it has none, or there is no such dish.
export async function getDishPhoto(
  supabase: AdminSupabase,
  dishId: string,
): Promise<string | null> {
  const dish = rowOrNull(
    "getDishPhoto",
    await supabase
      .from("dishes")
      .select("photo_url")
      .eq("id", dishId)
      .maybeSingle<{ photo_url: string | null }>(),
  );
  return dish?.photo_url ?? null;
}

// How many orders this dish is in.
export async function countDishOrders(supabase: AdminSupabase, dishId: string): Promise<number> {
  return countOf(
    "countDishOrders",
    await supabase
      .from("order_items")
      .select("dish_id", { count: "exact", head: true })
      .eq("dish_id", dishId),
  );
}

export async function insertDish(supabase: AdminSupabase, dish: DishValues): Promise<string> {
  const result = await supabase.from("dishes").insert(dish).select("id").single<{ id: string }>();
  return oneRow("insertDish", result).id;
}

export async function updateDish(
  supabase: AdminSupabase,
  dishId: string,
  dish: DishValues,
): Promise<void> {
  oneRow(
    "updateDish",
    await supabase
      .from("dishes")
      .update(dish)
      .eq("id", dishId)
      .select("id")
      .single<{ id: string }>(),
  );
}

export async function takeDishOffMenus(supabase: AdminSupabase, dishId: string): Promise<void> {
  succeed("takeDishOffMenus", await supabase.from("menu_items").delete().eq("dish_id", dishId));
}

export async function deleteDishRow(supabase: AdminSupabase, dishId: string): Promise<void> {
  succeed("deleteDishRow", await supabase.from("dishes").delete().eq("id", dishId));
}

export async function deletePhotoFile(supabase: AdminSupabase, name: string): Promise<void> {
  succeed("deletePhotoFile", await supabase.storage.from("dish-photos").remove([name]));
}

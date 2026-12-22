import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { AdminDishForEdit, AdminDishListItem } from "@/core/admin-views";
import type { DishError, DishFormData } from "@/core/schemas/admin-dish";
import { ownDishPhotoName } from "@/server/supabase/public";
import { rowOrNull, rowsOf } from "@/server/supabase/read";
import { logFailure } from "@/server/log";
import { requireAdmin, type AdminSupabase } from "./session";

export async function listDishes(): Promise<AdminDishListItem[]> {
  const supabase = await requireAdmin();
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

export async function getDish(dishId: string): Promise<AdminDishForEdit | null> {
  const supabase = await requireAdmin();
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

// Adds a dish (dishId null) or saves an existing one. Returns its id.
export async function saveDish(
  supabase: AdminSupabase,
  dishId: string | null,
  input: DishFormData,
): Promise<ActionResult<{ id: string }, DishError>> {
  // Only photos uploaded to Umama's own storage — or, for an existing dish,
  // the outside photo it already has, read from the database (U-04). What
  // the browser says the photo was before is never trusted.
  const photo = input.photo_url;
  if (photo && !ownDishPhotoName(photo)) {
    if (!dishId) return fail("bad_photo", { photo_url: ["bad_photo"] });
    const { data: stored, error: storedError } = await supabase
      .from("dishes")
      .select("photo_url")
      .eq("id", dishId)
      .maybeSingle<{ photo_url: string | null }>();
    if (storedError) {
      logFailure("saveDish.photo", storedError);
      return fail("save_failed");
    }
    if (stored?.photo_url !== photo) return fail("bad_photo", { photo_url: ["bad_photo"] });
  }

  const row = {
    category: input.category,
    name_he: input.name_he,
    name_en: input.name_en,
    note_he: input.note_he,
    note_en: input.note_en,
    description_he: input.description_he,
    description_en: input.description_en,
    price_agorot: input.price_agorot,
    photo_url: photo || null,
    active: input.active,
    sort_order: input.sort_order,
  };

  const { data, error } = dishId
    ? await supabase
        .from("dishes")
        .update(row)
        .eq("id", dishId)
        .select("id")
        .single<{ id: string }>()
    : await supabase.from("dishes").insert(row).select("id").single<{ id: string }>();
  if (error || !data) {
    logFailure("saveDish", error, error ? undefined : "no_data");
    return fail("save_failed");
  }
  return ok({ id: data.id });
}

// Deletes a dish for good. A dish someone already ordered can't be deleted:
// past orders point at it, so it can only be hidden. If the dish is on menus,
// it is taken off them first. Its photo is removed from storage too.
export async function deleteDish(
  supabase: AdminSupabase,
  dishId: string,
): Promise<ActionResult<null, DishError>> {
  // Both checks must succeed before anything is deleted: a failed count is
  // not zero, and a failed photo lookup would leave the photo behind (U-02).
  const [orderedResult, dishResult] = await Promise.all([
    supabase
      .from("order_items")
      .select("dish_id", { count: "exact", head: true })
      .eq("dish_id", dishId),
    supabase
      .from("dishes")
      .select("photo_url")
      .eq("id", dishId)
      .maybeSingle<{ photo_url: string | null }>(),
  ]);
  if (orderedResult.error || typeof orderedResult.count !== "number") {
    logFailure(
      "deleteDish.ordered",
      orderedResult.error,
      orderedResult.error ? undefined : "no_data",
    );
    return fail("delete_failed");
  }
  if (orderedResult.count > 0) return fail("dish_ordered");
  if (dishResult.error) {
    logFailure("deleteDish.photo", dishResult.error);
    return fail("delete_failed");
  }
  const dish = dishResult.data;

  const { error: itemsError } = await supabase.from("menu_items").delete().eq("dish_id", dishId);
  const { error } = itemsError
    ? { error: itemsError }
    : await supabase.from("dishes").delete().eq("id", dishId);
  if (error) {
    logFailure("deleteDish", error);
    return fail("delete_failed");
  }

  const photoName = dish?.photo_url ? ownDishPhotoName(dish.photo_url) : null;
  if (photoName) {
    const { error: photoError } = await supabase.storage.from("dish-photos").remove([photoName]);
    if (photoError) logFailure("deleteDish.removePhoto", photoError);
  }
  return ok(null);
}

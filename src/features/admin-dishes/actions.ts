"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/admin/session";
import { shekelsToAgorot, text } from "@/core/kitchen-time";
import type { DishCategory } from "@/core/db-types";

export type FormState = { error: string | null; saved?: boolean };

const PHOTO_PREFIX = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/dish-photos/`;

// Adds a dish (dishId null) or saves an existing one.
export async function saveDish(
  dishId: string | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const category = text(form, "category", 10) as DishCategory;
  if (!["mains", "sides", "salads"].includes(category)) return { error: "צריך לבחור קבוצה." };

  const name_he = text(form, "name_he", 80);
  const name_en = text(form, "name_en", 80);
  if (!name_he || !name_en) return { error: "צריך שם בעברית ובאנגלית." };

  const price = shekelsToAgorot(text(form, "price", 10));
  if (price === null || Number.isNaN(price)) return { error: "מחיר לא תקין." };

  const sort = Number(text(form, "sort_order", 6) || "0");
  if (!Number.isInteger(sort)) return { error: "סדר תצוגה צריך להיות מספר שלם." };

  // Only photos from Umama's own storage, or the old stock photos already saved.
  const photo = text(form, "photo_url", 500);
  if (photo && !photo.startsWith(PHOTO_PREFIX) && photo !== text(form, "photo_url_before", 500)) {
    return { error: "תמונה לא תקינה." };
  }

  const row = {
    category,
    name_he,
    name_en,
    note_he: text(form, "note_he", 120),
    note_en: text(form, "note_en", 120),
    description_he: text(form, "description_he"),
    description_en: text(form, "description_en"),
    price_agorot: price,
    photo_url: photo || null,
    active: form.get("active") === "on",
    sort_order: sort,
  };

  const { data, error } = dishId
    ? await supabase.from("dishes").update(row).eq("id", dishId).select("id").single<{ id: string }>()
    : await supabase.from("dishes").insert(row).select("id").single<{ id: string }>();
  if (error || !data) {
    console.error("saveDish:", error?.message);
    return { error: "לא נשמר. נסו שוב." };
  }

  updateTag("menu");
  revalidatePath("/admin", "layout");
  if (!dishId) redirect(`/admin/dishes/${data.id}?new=1`);
  return { error: null, saved: true };
}

// Deletes a dish for good. A dish someone already ordered can't be deleted:
// past orders point at it, so it can only be hidden. If the dish is on menus,
// it is taken off them first. Its photo is removed from storage too.
export async function deleteDish(dishId: string): Promise<FormState> {
  const supabase = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(dishId)) return { error: "מנה לא תקינה." };

  const { count: ordered, error: countError } = await supabase
    .from("order_items")
    .select("dish_id", { count: "exact", head: true })
    .eq("dish_id", dishId);
  if (countError) {
    console.error("deleteDish:", countError.message);
    return { error: "לא נמחק. נסו שוב." };
  }
  if (ordered) {
    return { error: "כבר הזמינו את המנה הזאת, אז אי אפשר למחוק אותה. אפשר להסתיר אותה במקום." };
  }

  const { data: dish } = await supabase
    .from("dishes")
    .select("photo_url")
    .eq("id", dishId)
    .maybeSingle<{ photo_url: string | null }>();

  const { error: itemsError } = await supabase.from("menu_items").delete().eq("dish_id", dishId);
  const { error } = itemsError
    ? { error: itemsError }
    : await supabase.from("dishes").delete().eq("id", dishId);
  if (error) {
    console.error("deleteDish:", error.message);
    return { error: "לא נמחק. נסו שוב." };
  }

  if (dish?.photo_url?.startsWith(PHOTO_PREFIX)) {
    const { error: photoError } = await supabase.storage
      .from("dish-photos")
      .remove([dish.photo_url.slice(PHOTO_PREFIX.length)]);
    if (photoError) console.error("deleteDish photo:", photoError.message);
  }

  updateTag("menu");
  revalidatePath("/admin", "layout");
  redirect("/admin/dishes");
}

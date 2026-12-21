"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/admin/session";
import {
  addDays,
  DEFAULT_PICKUP_SLOTS,
  israelLocalToIso,
  israelToday,
  positiveInt,
  shekelsToAgorot,
  text,
} from "@/core/kitchen-time";
import type { MenuItemRow, MenuStatus } from "@/core/db-types";

export type FormState = { error: string | null; saved?: boolean };

// A new Friday menu, as a hidden draft. Orders close Wednesday 22:00 by
// default. With "copy" on, it starts with the dishes, week prices and limits
// of the latest menu.
export async function createMenu(_prev: FormState, form: FormData): Promise<FormState> {
  const supabase = await requireAdmin();
  const friday = text(form, "friday_date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(friday) || new Date(`${friday}T00:00:00Z`).getUTCDay() !== 5) {
    return { error: "צריך לבחור יום שישי." };
  }
  if (friday < israelToday()) return { error: "התאריך כבר עבר." };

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
    if (error?.code === "23505") return { error: "כבר יש תפריט לשישי הזה." };
    console.error("createMenu:", error?.message);
    return { error: "לא נשמר. נסו שוב." };
  }

  if (form.get("copy") === "on" && latest) {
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

  revalidatePath("/admin", "layout");
  redirect(`/admin/menus/${menu.id}`);
}

// Saves the whole menu form: deadline, pickup times, status and dishes.
export async function saveMenu(
  menuId: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const supabase = await requireAdmin();

  const deadline = israelLocalToIso(text(form, "order_deadline", 16));
  if (!deadline) return { error: "שעת הסגירה להזמנות לא תקינה." };

  const slots = text(form, "pickup_slots")
    .split("\n")
    .map((s) => s.trim().slice(0, 40))
    .filter(Boolean);
  if (slots.length === 0 || slots.length > 10) {
    return { error: "צריך בין שעת איסוף אחת ל-10 (שורה לכל אחת)." };
  }

  const status = text(form, "status", 10) as MenuStatus;
  if (!["draft", "open", "closed"].includes(status)) return { error: "סטטוס לא תקין." };

  const chosen = form.getAll("dish").map(String);
  const items: MenuItemRow[] = [];
  for (const [index, dishId] of chosen.entries()) {
    if (!/^[0-9a-f-]{36}$/i.test(dishId)) return { error: "מנה לא תקינה." };
    const price = shekelsToAgorot(text(form, `price_${dishId}`, 10));
    const limit = positiveInt(text(form, `limit_${dishId}`, 10));
    if (Number.isNaN(price)) return { error: "מחיר לא תקין באחת המנות." };
    if (Number.isNaN(limit)) return { error: "מגבלת מנות לא תקינה באחת המנות." };
    items.push({ menu_id: menuId, dish_id: dishId, price_agorot: price, portion_limit: limit, sort_order: index });
  }
  if (status === "open" && items.length === 0) {
    return { error: "אי אפשר לפתוח תפריט בלי מנות." };
  }

  const { error: menuError } = await supabase
    .from("menus")
    .update({ order_deadline: deadline, pickup_slots: slots, status })
    .eq("id", menuId);
  if (menuError) {
    console.error("saveMenu:", menuError.message);
    return { error: "לא נשמר. נסו שוב." };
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
    return { error: "התפריט נשמר, אבל המנות לא. נסו שוב." };
  }

  updateTag("menu"); // the public page shows the change right away
  revalidatePath("/admin", "layout");
  return { error: null, saved: true };
}

// Only a menu nobody ordered from can be deleted.
export async function deleteMenu(menuId: string): Promise<FormState> {
  const supabase = await requireAdmin();
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("menu_id", menuId);
  if (count) return { error: "יש הזמנות בתפריט הזה, אז אי אפשר למחוק אותו. אפשר לסגור אותו." };
  const { error } = await supabase.from("menus").delete().eq("id", menuId);
  if (error) {
    console.error("deleteMenu:", error.message);
    return { error: "לא נמחק. נסו שוב." };
  }
  updateTag("menu");
  revalidatePath("/admin", "layout");
  redirect("/admin/menus");
}

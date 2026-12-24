"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { invalid, type ActionResult } from "@/core/action-result";
import {
  MENU_ERRORS,
  menuFormFields,
  menuFormSchema,
  menuIdSchema,
  menuInputName,
  type MenuError,
} from "@/core/schemas/admin-menu";
import * as deletion from "@/server/admin/menus/delete-menu";
import * as saving from "@/server/admin/menus/save-menu";
import { requireAdmin } from "@/server/admin/session";

// Saves the whole menu form: deadline, pickup times, status and dishes.
export async function saveMenu(
  menuId: string,
  form: FormData,
): Promise<ActionResult<null, MenuError>> {
  const supabase = await requireAdmin();
  const id = menuIdSchema.safeParse(menuId);
  if (!id.success) return invalid(id.error, MENU_ERRORS, "bad_menu");
  const parsed = menuFormSchema.safeParse(menuFormFields(form));
  if (!parsed.success) {
    const dishIds = form.getAll("dish").map(String);
    return invalid(parsed.error, MENU_ERRORS, "save_failed", (path) =>
      menuInputName(path, dishIds),
    );
  }

  const result = await saving.saveMenu(supabase, id.data, parsed.data);
  // items_not_saved: the menu row did save, and is live — refresh for it too.
  if (result.ok || result.error.code === "items_not_saved") {
    updateTag("menu"); // the public page shows the change right away
  }
  return result;
}

// Only a menu nobody ordered from can be deleted; then back to the list.
export async function deleteMenu(menuId: string): Promise<ActionResult<null, MenuError>> {
  const supabase = await requireAdmin();
  const id = menuIdSchema.safeParse(menuId);
  if (!id.success) return invalid(id.error, MENU_ERRORS, "bad_menu");

  const result = await deletion.deleteMenu(supabase, id.data);
  if (!result.ok) return result;

  updateTag("menu");
  redirect("/admin/menus");
}

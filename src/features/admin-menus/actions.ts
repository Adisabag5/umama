"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { formValues, invalid, keepValues, type ActionResult } from "@/core/action-result";
import {
  MENU_ERRORS,
  menuFormFields,
  menuFormSchema,
  menuInputName,
  menuIdSchema,
  newMenuFields,
  newMenuSchema,
  type MenuError,
} from "@/core/schemas/admin-menu";
import * as menus from "@/server/admin/menus";
import { requireAdmin } from "@/server/admin/session";

export type MenuFormResult = ActionResult<null, MenuError> | null;

// A new Friday menu, as a hidden draft; then its editor opens.
export async function createMenu(_prev: MenuFormResult, form: FormData): Promise<MenuFormResult> {
  const supabase = await requireAdmin();
  const parsed = newMenuSchema.safeParse(newMenuFields(form));
  if (!parsed.success) {
    return keepValues(invalid(parsed.error, MENU_ERRORS, "save_failed"), formValues(form));
  }

  const result = await menus.createMenu(supabase, parsed.data);
  if (!result.ok) return keepValues(result, formValues(form));

  revalidatePath("/admin", "layout");
  const { id, dishesCopied } = result.data;
  redirect(dishesCopied ? `/admin/menus/${id}` : `/admin/menus/${id}?copy=failed`);
}

// Saves the whole menu form: deadline, pickup times, status and dishes.
export async function saveMenu(
  menuId: string,
  _prev: MenuFormResult,
  form: FormData,
): Promise<MenuFormResult> {
  const supabase = await requireAdmin();
  const id = menuIdSchema.safeParse(menuId);
  if (!id.success) return invalid(id.error, MENU_ERRORS, "bad_menu");
  const parsed = menuFormSchema.safeParse(menuFormFields(form));
  if (!parsed.success) {
    const dishIds = form.getAll("dish").map(String);
    const inputName = (path: string) => menuInputName(path, dishIds);
    return keepValues(
      invalid(parsed.error, MENU_ERRORS, "save_failed", inputName),
      formValues(form),
    );
  }

  const result = await menus.saveMenu(supabase, id.data, parsed.data);
  // items_not_saved: the menu row did save, and is live — refresh for it too.
  if (result.ok || result.error.code === "items_not_saved") {
    updateTag("menu"); // the public page shows the change right away
    revalidatePath("/admin", "layout");
  }
  return result.ok ? result : keepValues(result, formValues(form));
}

// Only a menu nobody ordered from can be deleted; then back to the list.
export async function deleteMenu(menuId: string): Promise<ActionResult<null, MenuError>> {
  const supabase = await requireAdmin();
  const id = menuIdSchema.safeParse(menuId);
  if (!id.success) return invalid(id.error, MENU_ERRORS, "bad_menu");

  const result = await menus.deleteMenu(supabase, id.data);
  if (!result.ok) return result;

  updateTag("menu");
  revalidatePath("/admin", "layout");
  redirect("/admin/menus");
}

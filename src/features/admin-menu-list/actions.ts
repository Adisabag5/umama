"use server";

import { redirect } from "next/navigation";
import { invalid, type ActionResult } from "@/core/action-result";
import {
  MENU_ERRORS,
  newMenuFields,
  newMenuSchema,
  type MenuError,
} from "@/core/schemas/admin-menu";
import * as menus from "@/server/admin/menus/create-menu";
import { requireAdmin } from "@/server/admin/session";

// A new Friday menu, as a hidden draft; then its editor opens.
export async function createMenu(form: FormData): Promise<ActionResult<null, MenuError>> {
  const supabase = await requireAdmin();
  const parsed = newMenuSchema.safeParse(newMenuFields(form));
  if (!parsed.success) return invalid(parsed.error, MENU_ERRORS, "save_failed");

  const result = await menus.createMenu(supabase, parsed.data);
  if (!result.ok) return result;

  const { id, dishesCopied } = result.data;
  redirect(dishesCopied ? `/admin/menus/${id}` : `/admin/menus/${id}?copy=failed`);
}

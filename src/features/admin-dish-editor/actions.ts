"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { invalid, type ActionResult } from "@/core/action-result";
import {
  DISH_ERRORS,
  dishFormFields,
  dishFormSchema,
  dishInputName,
  dishIdSchema,
  existingDishIdSchema,
  type DishError,
} from "@/core/schemas/admin-dish";
import * as deletion from "@/server/admin/dishes/delete-dish";
import * as saving from "@/server/admin/dishes/save-dish";
import { requireAdmin } from "@/server/admin/session";

// Adds a dish (dishId null) or saves an existing one. A new dish opens on its
// own page afterwards.
export async function saveDish(
  dishId: string | null,
  form: FormData,
): Promise<ActionResult<null, DishError>> {
  const supabase = await requireAdmin();
  const id = dishIdSchema.safeParse(dishId);
  if (!id.success) return invalid(id.error, DISH_ERRORS, "bad_dish");
  const parsed = dishFormSchema.safeParse(dishFormFields(form));
  if (!parsed.success) return invalid(parsed.error, DISH_ERRORS, "save_failed", dishInputName);

  const result = await saving.saveDish(supabase, id.data, parsed.data);
  if (!result.ok) return result;

  updateTag("menu");
  if (!id.data) redirect(`/admin/dishes/${result.data.id}?new=1`);
  return { ok: true, data: null };
}

// Deletes a dish for good (see server/admin/dishes/delete-dish.ts), then back to the list.
export async function deleteDish(dishId: string): Promise<ActionResult<null, DishError>> {
  const supabase = await requireAdmin();
  const id = existingDishIdSchema.safeParse(dishId);
  if (!id.success) return invalid(id.error, DISH_ERRORS, "bad_dish");

  const result = await deletion.deleteDish(supabase, id.data);
  if (!result.ok) return result;

  updateTag("menu");
  redirect("/admin/dishes");
}

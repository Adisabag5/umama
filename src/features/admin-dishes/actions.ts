"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { formValues, invalid, keepValues, type ActionResult } from "@/core/action-result";
import {
  DISH_ERRORS,
  dishFormFields,
  dishFormSchema,
  dishInputName,
  dishIdSchema,
  existingDishIdSchema,
  type DishError,
} from "@/core/schemas/admin-dish";
import * as dishes from "@/server/admin/dishes";
import { requireAdmin } from "@/server/admin/session";

export type DishFormResult = ActionResult<null, DishError> | null;

// Adds a dish (dishId null) or saves an existing one. A new dish opens on its
// own page afterwards.
export async function saveDish(
  dishId: string | null,
  _prev: DishFormResult,
  form: FormData,
): Promise<DishFormResult> {
  const supabase = await requireAdmin();
  const id = dishIdSchema.safeParse(dishId);
  if (!id.success) return invalid(id.error, DISH_ERRORS, "bad_dish");
  const parsed = dishFormSchema.safeParse(dishFormFields(form));
  if (!parsed.success) {
    return keepValues(
      invalid(parsed.error, DISH_ERRORS, "save_failed", dishInputName),
      formValues(form),
    );
  }

  const result = await dishes.saveDish(supabase, id.data, parsed.data);
  if (!result.ok) return keepValues(result, formValues(form));

  updateTag("menu");
  revalidatePath("/admin", "layout");
  if (!id.data) redirect(`/admin/dishes/${result.data.id}?new=1`);
  return { ok: true, data: null };
}

// Deletes a dish for good (see server/admin/dishes.ts), then back to the list.
export async function deleteDish(dishId: string): Promise<ActionResult<null, DishError>> {
  const supabase = await requireAdmin();
  const id = existingDishIdSchema.safeParse(dishId);
  if (!id.success) return invalid(id.error, DISH_ERRORS, "bad_dish");

  const result = await dishes.deleteDish(supabase, id.data);
  if (!result.ok) return result;

  updateTag("menu");
  revalidatePath("/admin", "layout");
  redirect("/admin/dishes");
}

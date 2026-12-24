import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { DishError, DishFormData } from "@/core/schemas/admin-dish";
import { orFail } from "@/server/admin/or-fail";
import type { AdminSupabase } from "@/server/admin/session";
import { ownDishPhotoName } from "@/server/supabase/public";
import { getDishPhoto, insertDish, updateDish } from "./queries";

type Saved = ActionResult<{ id: string }, DishError>;

// Adds a dish (dishId null) or saves an existing one. Returns its id.
export function saveDish(
  supabase: AdminSupabase,
  dishId: string | null,
  input: DishFormData,
): Promise<Saved> {
  return orFail("save_failed", async (): Promise<Saved> => {
    if (!(await photoAllowed(supabase, dishId, input.photo_url))) {
      return fail("bad_photo", { photo_url: ["bad_photo"] });
    }
    const dish = { ...input, photo_url: input.photo_url || null };
    if (dishId === null) return ok({ id: await insertDish(supabase, dish) });
    await updateDish(supabase, dishId, dish);
    return ok({ id: dishId });
  });
}

// Only photos uploaded to Umama's own storage — or, for an existing dish, the
// outside photo it already has, read from the database (U-04). What the
// browser says the photo was before is never trusted.
async function photoAllowed(supabase: AdminSupabase, dishId: string | null, photo: string) {
  if (!photo || ownDishPhotoName(photo)) return true;
  return dishId !== null && (await getDishPhoto(supabase, dishId)) === photo;
}

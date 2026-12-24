import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import type { DishError } from "@/core/schemas/admin-dish";
import { orFail, worked } from "@/server/admin/or-fail";
import type { AdminSupabase } from "@/server/admin/session";
import { ownDishPhotoName } from "@/server/supabase/public";
import {
  countDishOrders,
  deleteDishRow,
  deletePhotoFile,
  getDishPhoto,
  takeDishOffMenus,
} from "./queries";

type Deleted = ActionResult<null, DishError>;

// Deletes a dish for good, with its photo. A dish someone already ordered
// can't be deleted: past orders point at it, so it can only be hidden.
export function deleteDish(supabase: AdminSupabase, dishId: string): Promise<Deleted> {
  return orFail("delete_failed", async (): Promise<Deleted> => {
    // Both must be known before anything is deleted (U-02).
    const [orders, photo] = await Promise.all([
      countDishOrders(supabase, dishId),
      getDishPhoto(supabase, dishId),
    ]);
    if (orders > 0) return fail("dish_ordered");

    await takeDishOffMenus(supabase, dishId);
    await deleteDishRow(supabase, dishId);

    // The dish is gone either way; a photo left behind is harmless.
    const photoName = photo && ownDishPhotoName(photo);
    if (photoName) await worked(() => deletePhotoFile(supabase, photoName));
    return ok(null);
  });
}

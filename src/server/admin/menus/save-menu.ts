import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import { menuDishes } from "@/core/new-menu";
import type { MenuError, MenuFormData } from "@/core/schemas/admin-menu";
import { orFail, worked } from "@/server/admin/or-fail";
import type { AdminSupabase } from "@/server/admin/session";
import { deleteOtherMenuDishes, updateMenu, upsertMenuDishes } from "./queries";

type Saved = ActionResult<null, MenuError>;

// Saves the whole menu form: deadline, pickup times, status and dishes.
//
// Not one transaction (CLAUDE.md, DA-10): the menu row, then its dishes. The
// chosen dishes are saved before the dropped ones are removed, so a failure
// part-way never leaves fewer dishes than either version had. items_not_saved:
// the menu row is saved and live, its dishes aren't (U-06).
export function saveMenu(
  supabase: AdminSupabase,
  menuId: string,
  input: MenuFormData,
): Promise<Saved> {
  return orFail("save_failed", async (): Promise<Saved> => {
    const exists = await updateMenu(supabase, menuId, input);
    if (!exists) return fail("bad_menu");

    const dishes = menuDishes(input.dishes);
    const dishesSaved = await worked(async () => {
      await upsertMenuDishes(supabase, menuId, dishes);
      await deleteOtherMenuDishes(supabase, menuId, dishes);
    });
    return dishesSaved ? ok(null) : fail("items_not_saved");
  });
}

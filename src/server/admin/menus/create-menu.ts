import "server-only";
import { fail, ok, type ActionResult } from "@/core/action-result";
import { israelToday } from "@/core/kitchen-time";
import { newMenu, type MenuDish } from "@/core/new-menu";
import type { MenuError, NewMenuData } from "@/core/schemas/admin-menu";
import { orFail, worked } from "@/server/admin/or-fail";
import type { AdminSupabase } from "@/server/admin/session";
import {
  deleteMenuRow,
  findLatestMenu,
  insertMenu,
  insertMenuDishes,
  listActiveMenuDishes,
} from "./queries";

type Created = ActionResult<{ id: string; dishesCopied: boolean }, MenuError>;

// A new Friday menu, as a hidden draft. With "copy" on, it starts with the
// dishes, week prices and limits of the latest menu.
export function createMenu(supabase: AdminSupabase, input: NewMenuData): Promise<Created> {
  return orFail("save_failed", async (): Promise<Created> => {
    const friday = input.friday_date;
    if (friday < israelToday()) return fail("date_passed", { friday_date: ["date_passed"] });

    // Everything that can fail is read before anything is created (U-05).
    const latest = await findLatestMenu(supabase);
    const dishes = input.copy && latest ? await listActiveMenuDishes(supabase, latest.id) : [];

    const id = await insertMenu(supabase, newMenu(friday, latest));
    if (id === null) return fail("menu_exists", { friday_date: ["menu_exists"] });
    return addDishesOrUndo(supabase, id, dishes);
  });
}

// Not one transaction (CLAUDE.md, DA-10): if the dishes don't save, the new
// menu is deleted again. Only if that fails too does it stay, without dishes,
// and the answer says so.
async function addDishesOrUndo(
  supabase: AdminSupabase,
  id: string,
  dishes: MenuDish[],
): Promise<Created> {
  if (await worked(() => insertMenuDishes(supabase, id, dishes))) {
    return ok({ id, dishesCopied: true });
  }
  const undone = await worked(() => deleteMenuRow(supabase, id, "createMenu.undo"));
  return undone ? fail("copy_failed") : ok({ id, dishesCopied: false });
}

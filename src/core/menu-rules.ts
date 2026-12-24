import type { ActionResult } from "./action-result";
import type { MenuError } from "./schemas/admin-menu";

// Decisions about a saved menu that both the admin's screens and the server make.

// Only a menu nobody ordered from can be deleted.
export function canDeleteMenu(orderCount: number): boolean {
  return orderCount === 0;
}

// Whether this answer to a save means the menu is different now.
// items_not_saved: its dishes weren't saved, but the menu row was, and is live.
export function menuChanged(result: ActionResult<unknown, MenuError>): boolean {
  return result.ok || result.error.code === "items_not_saved";
}

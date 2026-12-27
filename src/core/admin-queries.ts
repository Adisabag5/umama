// The admin's reads, as the browser cache (TanStack Query) and the endpoints
// under /api/admin know them. Shared by the server, which fills the cache on
// the first load, and the browser, which refreshes it.

import { UUID } from "./schemas/fields";

// The Friday picked by ?menu= (the orders page's address and its endpoint).
// Null, for the nearest Friday, unless it is an id. Everyone who reads ?menu=
// uses this, so the server and the browser keep the orders under the same key.
export const pickedMenuId = (menu: string | null) => (menu && UUID.test(menu) ? menu : null);

export const adminKeys = {
  all: ["admin"],
  // Every Friday's orders kept so far.
  allOrders: ["admin", "orders"],
  // menuId null: the nearest Friday, chosen by the server.
  orders: (menuId: string | null) => ["admin", "orders", menuId],
  menus: ["admin", "menus"],
  dishes: ["admin", "dishes"],
  // What an edit form starts from.
  editors: ["admin", "editor"],
  menuEditor: (id: string) => ["admin", "editor", "menu", id],
  dishEditor: (id: string) => ["admin", "editor", "dish", id],
} as const;

export const adminPaths = {
  orders: (menuId: string | null) =>
    menuId ? `/api/admin/orders?menu=${encodeURIComponent(menuId)}` : "/api/admin/orders",
  menus: "/api/admin/menus",
  dishes: "/api/admin/dishes",
  menu: (id: string) => `/api/admin/menus/${encodeURIComponent(id)}`,
  dish: (id: string) => `/api/admin/dishes/${encodeURIComponent(id)}`,
} as const;

// Allowed staleness. Until a kept copy is this old, opening its page (or coming
// back to the tab) asks the server for nothing. After that the copy still shows
// at once, and a fresh one replaces it. The admin's own saves always refresh.
// Orders arrive from clients, and the menus page counts them: a minute.
export const ORDERS_STALE_MS = 60_000;
export const MENUS_STALE_MS = 60_000;
// Dishes change only when Adi saves one.
export const DISHES_STALE_MS = 5 * 60_000;
// An edit form is reused for this long after leaving it. Then it loads again
// before it is shown: a form that starts from old values would save them over
// newer ones.
export const EDITOR_KEPT_MS = 30_000;

// saved_not_reloaded: a save worked, but reading back what it saved didn't.
export type AdminReadError = "signed_out" | "not_admin" | "read_failed" | "saved_not_reloaded";

// A read that didn't work, by its code. "Not found" is not an error: it is null.
export class AdminReadFailed extends Error {
  constructor(readonly code: AdminReadError) {
    super(code);
    this.name = "AdminReadFailed";
  }
}

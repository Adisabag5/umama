// The admin's reads, as the browser cache (TanStack Query) and the endpoints
// under /api/admin know them. Shared by the server, which fills the cache on
// the first load, and the browser, which refreshes it.

export const adminKeys = {
  all: ["admin"],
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

// Allowed staleness. The lists always show the kept copy at once; when it is
// older than this, a fresh one is fetched and replaces it.
export const LIST_STALE_MS = 5_000;
// An edit form is reused for this long after leaving it. Then it loads again
// before it is shown: a form that starts from old values would save them over
// newer ones.
export const EDITOR_KEPT_MS = 30_000;

export type AdminReadError = "signed_out" | "not_admin" | "read_failed";

// A read that didn't work, by its code. "Not found" is not an error: it is null.
export class AdminReadFailed extends Error {
  constructor(readonly code: AdminReadError) {
    super(code);
    this.name = "AdminReadFailed";
  }
}

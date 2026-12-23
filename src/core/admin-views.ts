import type { ClientRow, DishRow, MenuItemRow, MenuRow, OrderItemRow, OrderRow } from "./db-types";

// What the admin pages read (server/admin returns exactly these).

export type AdminDishListItem = Pick<
  DishRow,
  "id" | "category" | "name_he" | "note_he" | "price_agorot" | "photo_url" | "active" | "sort_order"
>;

export type AdminMenuListItem = Pick<
  MenuRow,
  "id" | "friday_date" | "order_deadline" | "status"
> & {
  menu_items: { count: number }[];
  orders: { count: number }[];
};

export type AdminMenuChoice = Pick<MenuRow, "id" | "friday_date" | "status">;

export type AdminMenusPage = { menus: AdminMenuListItem[]; suggestedFriday: string };

// Views of the tables for the admin pages: only the columns a page uses, each
// read with that column list, never select("*") (U-14).

export type AdminOrder = Pick<
  OrderRow,
  "id" | "number" | "client_name" | "pickup_slot" | "client_notes" | "status" | "total_agorot"
> & {
  clients: Pick<ClientRow, "phone">; // never clients.notes: Adi's private notes
  order_items: Pick<OrderItemRow, "dish_id" | "dish_name_he" | "quantity">[];
};

// menuId: the Friday shown, null when there are no menus yet.
export type AdminOrdersPage = {
  menus: AdminMenuChoice[];
  menuId: string | null;
  orders: AdminOrder[];
};

export type AdminEditorDishRow = Pick<
  DishRow,
  "id" | "category" | "name_he" | "price_agorot" | "active" | "sort_order"
>;

// The dish form: every field it edits, not created_at.
export type AdminDishForEdit = Omit<DishRow, "created_at">;

export type AdminEditorMenu = Pick<
  MenuRow,
  "id" | "friday_date" | "order_deadline" | "pickup_slots" | "status"
>;
export type AdminEditorItem = Pick<
  MenuItemRow,
  "dish_id" | "price_agorot" | "portion_limit" | "sort_order"
>;

export type AdminMenuForEditor = {
  menu: AdminEditorMenu;
  items: AdminEditorItem[];
  dishes: AdminEditorDishRow[];
  orderCount: number;
};

import type {
  ClientRow,
  DishRow,
  MenuItemRow,
  MenuRow,
  OrderItemRow,
  OrderRow,
} from "./db-types";

// What the admin pages read (server/admin returns exactly these).

export type AdminDishListItem = Pick<
  DishRow,
  "id" | "category" | "name_he" | "note_he" | "price_agorot" | "photo_url" | "active" | "sort_order"
>;

export type AdminMenuListItem = Pick<MenuRow, "id" | "friday_date" | "order_deadline" | "status"> & {
  menu_items: { count: number }[];
  orders: { count: number }[];
};

export type AdminMenuChoice = Pick<MenuRow, "id" | "friday_date" | "status">;

export type AdminOrder = OrderRow & {
  clients: Pick<ClientRow, "name" | "phone" | "notes">;
  order_items: Pick<OrderItemRow, "dish_id" | "dish_name_he" | "quantity">[];
};

export type AdminEditorDishRow = Pick<
  DishRow,
  "id" | "category" | "name_he" | "price_agorot" | "active" | "sort_order"
>;

export type AdminMenuForEditor = {
  menu: MenuRow;
  items: MenuItemRow[];
  dishes: AdminEditorDishRow[];
  orderCount: number;
};

// The shape of each table, as written in supabase/migrations.
// Keep the two in step: change a table there, change its type here.
// Money is in agorot (₪45 = 4500).

export type DishCategory = "mains" | "sides" | "salads";
export type MenuStatus = "draft" | "open" | "closed";
export type OrderStatus = "new" | "confirmed" | "paid" | "picked_up" | "cancelled";

export type DishRow = {
  id: string;
  category: DishCategory;
  name_he: string;
  name_en: string;
  note_he: string;
  note_en: string;
  description_he: string;
  description_en: string;
  price_agorot: number;
  photo_url: string | null;
  active: boolean;
  sort_order: number;
  created_at: string;
};

export type MenuRow = {
  id: string;
  friday_date: string; // YYYY-MM-DD
  order_deadline: string; // ISO timestamp
  pickup_slots: string[];
  status: MenuStatus;
  created_at: string;
};

export type MenuItemRow = {
  menu_id: string;
  dish_id: string;
  price_agorot: number | null; // null = the dish's own price
  portion_limit: number | null; // null = no limit
  sort_order: number;
};

export type ClientRow = {
  id: string;
  phone: string; // +972501234567
  name: string;
  notes: string;
  created_at: string;
};

export type OrderRow = {
  id: string;
  number: number;
  menu_id: string;
  client_id: string;
  client_name: string; // as typed on this order; the client's own name may differ
  pickup_slot: string;
  client_notes: string;
  status: OrderStatus;
  total_agorot: number;
  request_id: string | null; // the same for every retry of one order
  created_at: string;
};

export type OrderItemRow = {
  order_id: string;
  dish_id: string;
  dish_name_he: string;
  dish_name_en: string;
  quantity: number;
  unit_price_agorot: number;
};

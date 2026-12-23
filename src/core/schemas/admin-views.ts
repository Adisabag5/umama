import { z } from "zod";
import type {
  AdminDishForEdit,
  AdminDishListItem,
  AdminMenuForEditor,
  AdminMenusPage,
  AdminOrdersPage,
} from "@/core/admin-views";
import { DISH_CATEGORIES, MENU_STATUSES, ORDER_STATUSES } from "@/core/menu";

// What each endpoint under /api/admin answers (CA-11). `satisfies` keeps each
// schema in step with the type the server returns.

const category = z.enum(DISH_CATEGORIES);
const menuStatus = z.enum(MENU_STATUSES);
const counts = z.array(z.object({ count: z.number() }));

export const dishListSchema = z.array(
  z.object({
    id: z.string(),
    category,
    name_he: z.string(),
    note_he: z.string(),
    price_agorot: z.number(),
    photo_url: z.string().nullable(),
    active: z.boolean(),
    sort_order: z.number(),
  }),
) satisfies z.ZodType<AdminDishListItem[]>;

export const dishForEditSchema = z.object({
  id: z.string(),
  category,
  name_he: z.string(),
  name_en: z.string(),
  note_he: z.string(),
  note_en: z.string(),
  description_he: z.string(),
  description_en: z.string(),
  price_agorot: z.number(),
  photo_url: z.string().nullable(),
  active: z.boolean(),
  sort_order: z.number(),
}) satisfies z.ZodType<AdminDishForEdit>;

export const menusPageSchema = z.object({
  menus: z.array(
    z.object({
      id: z.string(),
      friday_date: z.string(),
      order_deadline: z.string(),
      status: menuStatus,
      menu_items: counts,
      orders: counts,
    }),
  ),
  suggestedFriday: z.string(),
}) satisfies z.ZodType<AdminMenusPage>;

export const menuForEditorSchema = z.object({
  menu: z.object({
    id: z.string(),
    friday_date: z.string(),
    order_deadline: z.string(),
    pickup_slots: z.array(z.string()),
    status: menuStatus,
  }),
  items: z.array(
    z.object({
      dish_id: z.string(),
      price_agorot: z.number().nullable(),
      portion_limit: z.number().nullable(),
      sort_order: z.number(),
    }),
  ),
  dishes: z.array(
    z.object({
      id: z.string(),
      category,
      name_he: z.string(),
      price_agorot: z.number(),
      active: z.boolean(),
      sort_order: z.number(),
    }),
  ),
  orderCount: z.number(),
}) satisfies z.ZodType<AdminMenuForEditor>;

export const ordersPageSchema = z.object({
  menus: z.array(z.object({ id: z.string(), friday_date: z.string(), status: menuStatus })),
  menuId: z.string().nullable(),
  orders: z.array(
    z.object({
      id: z.string(),
      number: z.number(),
      client_name: z.string(),
      pickup_slot: z.string(),
      client_notes: z.string(),
      status: z.enum(ORDER_STATUSES),
      total_agorot: z.number(),
      clients: z.object({ phone: z.string(), notes: z.string() }),
      order_items: z.array(
        z.object({ dish_id: z.string(), dish_name_he: z.string(), quantity: z.number() }),
      ),
    }),
  ),
}) satisfies z.ZodType<AdminOrdersPage>;

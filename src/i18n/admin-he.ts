import type { DishCategory, MenuStatus, OrderStatus } from "@/core/db-types";

// Hebrew names for the admin page.
export const orderStatusLabel: Record<OrderStatus, string> = {
  new: "חדשה",
  confirmed: "אושרה",
  paid: "שולמה",
  picked_up: "נאספה",
  cancelled: "בוטלה",
};
export const orderStatuses = Object.keys(orderStatusLabel) as OrderStatus[];

export const menuStatusLabel: Record<MenuStatus, string> = {
  draft: "טיוטה (מוסתר)",
  open: "פתוח להזמנות",
  closed: "סגור להזמנות",
};

export const categoryLabel: Record<DishCategory, string> = {
  mains: "מנות עיקריות",
  sides: "תוספות",
  salads: "סלטים ועוד",
};

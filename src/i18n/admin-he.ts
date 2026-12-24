import type { DishCategory, MenuStatus, OrderStatus } from "@/core/db-types";
import type { DishError } from "@/core/schemas/admin-dish";
import type { MenuError } from "@/core/schemas/admin-menu";
import type { OrderStatusError } from "@/core/schemas/admin-order";
import type { SignInError } from "@/core/schemas/admin-auth";

// Hebrew text for the admin page. The admin is Hebrew only and has no
// dictionary yet (an exception in CLAUDE.md); the labels and error texts that
// are shared between screens live here.
export const orderStatusLabel: Record<OrderStatus, string> = {
  new: "חדשה",
  confirmed: "אושרה",
  paid: "שולמה",
  picked_up: "נאספה",
  cancelled: "בוטלה",
};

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

export const dishErrorText: Record<DishError, string> = {
  bad_category: "צריך לבחור קבוצה.",
  missing_name: "צריך שם בעברית ובאנגלית.",
  bad_price: "מחיר לא תקין.",
  bad_sort_order: "סדר תצוגה צריך להיות מספר שלם.",
  bad_photo: "תמונה לא תקינה.",
  bad_dish: "מנה לא תקינה.",
  save_failed: "לא נשמר. נסו שוב.",
  delete_failed: "לא נמחק. נסו שוב.",
  dish_ordered: "כבר הזמינו את המנה הזאת, אז אי אפשר למחוק אותה. אפשר להסתיר אותה במקום.",
};

export const menuErrorText: Record<MenuError, string> = {
  not_friday: "צריך לבחור יום שישי.",
  date_passed: "התאריך כבר עבר.",
  menu_exists: "כבר יש תפריט לשישי הזה.",
  bad_menu: "תפריט לא תקין.",
  bad_deadline: "שעת הסגירה להזמנות לא תקינה.",
  bad_pickup_slots: "צריך בין שעת איסוף אחת ל-10 (שורה לכל אחת).",
  bad_status: "סטטוס לא תקין.",
  bad_dish: "מנה לא תקינה.",
  bad_menu_price: "מחיר לא תקין באחת המנות.",
  bad_limit: "מגבלת מנות לא תקינה באחת המנות.",
  open_without_dishes: "אי אפשר לפתוח תפריט בלי מנות.",
  save_failed: "לא נשמר. נסו שוב.",
  items_not_saved: "התפריט נשמר, אבל המנות לא. נסו שוב.",
  copy_failed: "לא הצלחנו להעתיק את המנות מהשבוע הקודם, אז התפריט לא נוצר. נסו שוב.",
  delete_failed: "לא נמחק. נסו שוב.",
  menu_has_orders: "יש הזמנות בתפריט הזה, אז אי אפשר למחוק אותו. אפשר לסגור אותו.",
};

export const orderStatusErrorText: Record<OrderStatusError, string> = {
  bad_input: "לא נשמר, נסו שוב",
  save_failed: "לא נשמר, נסו שוב",
  sold_out: "המנות של ההזמנה הזאת כבר נמכרו להזמנות אחרות, אז אי אפשר להחזיר אותה.",
  not_found: "ההזמנה לא נמצאה. רעננו את הדף.",
};

// Messages shown by admin widgets that save on their own.
export const adminNoticeText = {
  fixFields: "יש שדות לתקן, הם מסומנים למעלה.",
  // A save got no answer: it may or may not have worked.
  noAnswer: "לא קיבלנו תשובה, אז לא ברור אם זה נשמר. בדקו את החיבור ונסו שוב.",
  deleteNoAnswer: "לא קיבלנו תשובה, אז לא ברור אם זה נמחק. בדקו את החיבור ונסו שוב.",
  signInNoAnswer: "לא קיבלנו תשובה. בדקו את החיבור ונסו שוב.",
  signOutFailed: "לא הצלחנו לצאת. נסו שוב.",
  loadFailedTitle: "לא הצלחנו לטעון את הדף",
  loadFailedBody: "בדקו את החיבור ונסו שוב.",
  savedNotReloadedTitle: "השינויים נשמרו",
  savedNotReloadedBody: "אבל לא הצלחנו לטעון את הדף מחדש. בדקו את החיבור ונסו שוב.",
  retry: "לנסות שוב",
  notRefreshed: "לא הצלחנו לרענן. מה שמוצג כאן אולי לא מעודכן.",
  noDishes: "עוד אין מנות.",
  dishesNotCopied: "התפריט נוצר, אבל המנות מהשבוע הקודם לא הועתקו. אפשר לסמן אותן כאן ולשמור.",
  noMenus: "עוד אין תפריטים. אפשר ליצור את הראשון למעלה.",
  photoUploadFailed: "ההעלאה לא הצליחה. נסו תמונה אחרת.",
} as const;

export const signInErrorText: Record<SignInError, string> = {
  missing_credentials: "צריך אימייל וסיסמה.",
  wrong_credentials: "האימייל או הסיסמה לא נכונים.",
  not_admin: "לחשבון הזה אין הרשאת ניהול.",
};

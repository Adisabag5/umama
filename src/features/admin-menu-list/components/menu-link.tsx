import Link from "next/link";
import { card } from "@/components/ui/admin-classes";
import type { AdminMenuListItem } from "@/core/admin-views";
import { formatDeadline, formatFriday } from "@/core/format";
import { menuStatusLabel } from "@/i18n/admin-he";

// One Friday's menu in the list; opens its editor.
export function MenuLink({ menu }: { menu: AdminMenuListItem }) {
  const dishCount = menu.menu_items[0]?.count ?? 0;
  const orderCount = menu.orders[0]?.count ?? 0;

  return (
    <Link
      href={`/admin/menus/${menu.id}`}
      className={`${card} flex items-center justify-between gap-3 hover:bg-surface-soft`}
    >
      <div>
        <p className="font-medium">שישי {formatFriday(menu.friday_date, "he")}</p>
        <p className="text-sm text-ink-muted">
          {dishCount} מנות · {orderCount} הזמנות · סגירה {formatDeadline(menu.order_deadline, "he")}
        </p>
      </div>
      <span
        className={`rounded-full px-3 py-1 text-xs ${menu.status === "open" ? "bg-accent text-accent-ink" : "bg-surface-soft text-ink-muted"}`}
      >
        {menuStatusLabel[menu.status]}
      </span>
    </Link>
  );
}

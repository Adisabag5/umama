import Link from "next/link";
import { formatDeadline, formatFriday } from "@/core/format";
import { israelToday, suggestFriday } from "@/core/kitchen-time";
import { card } from "@/components/ui/admin-classes";
import { NewMenuForm } from "@/features/admin-menus/new-menu-form";
import { EmptyNote } from "@/components/empty-note";
import { adminNoticeText, menuStatusLabel } from "@/i18n/admin-he";
import { listMenus } from "@/server/admin/menus";
import { requireAdmin } from "@/server/admin/session";

export default async function MenusPage() {
  await requireAdmin();
  const menus = await listMenus();
  const suggested = suggestFriday(israelToday(), new Set(menus.map((m) => m.friday_date)));

  return (
    <main className="flex flex-col gap-5 pt-5">
      <h1 className="text-xl font-medium">תפריט שבועי</h1>
      <NewMenuForm suggested={suggested} />
      {menus.length === 0 && <EmptyNote>{adminNoticeText.noMenus}</EmptyNote>}
      <ul className="flex flex-col gap-3">
        {menus.map((m) => (
          <li key={m.id}>
            <Link
              href={`/admin/menus/${m.id}`}
              className={`${card} flex items-center justify-between gap-3 hover:bg-surface-soft`}
            >
              <div>
                <p className="font-medium">שישי {formatFriday(m.friday_date, "he")}</p>
                <p className="text-sm text-ink-muted">
                  {m.menu_items[0]?.count ?? 0} מנות · {m.orders[0]?.count ?? 0} הזמנות · סגירה{" "}
                  {formatDeadline(m.order_deadline, "he")}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs ${m.status === "open" ? "bg-accent text-accent-ink" : "bg-surface-soft text-ink-muted"}`}
              >
                {menuStatusLabel[m.status]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

import Link from "next/link";
import { requireAdmin } from "@/server/admin/session";
import { israelToday, nextFriday } from "@/core/kitchen-time";
import { menuStatusLabel } from "@/i18n/admin-he";
import type { MenuRow } from "@/core/db-types";
import { formatDeadline, formatFriday } from "@/core/format";
import { card } from "@/components/ui/admin-classes";
import { NewMenuForm } from "@/features/admin-menus/new-menu-form";

type MenuListRow = Pick<MenuRow, "id" | "friday_date" | "order_deadline" | "status"> & {
  menu_items: { count: number }[];
  orders: { count: number }[];
};

export default async function MenusPage() {
  const supabase = await requireAdmin();
  const { data: menus } = await supabase
    .from("menus")
    .select("id, friday_date, order_deadline, status, menu_items(count), orders(count)")
    .order("friday_date", { ascending: false })
    .limit(20)
    .returns<MenuListRow[]>();

  const taken = new Set((menus ?? []).map((m) => m.friday_date));
  let suggested = nextFriday(israelToday());
  while (taken.has(suggested)) {
    const d = new Date(`${suggested}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7);
    suggested = d.toISOString().slice(0, 10);
  }

  return (
    <main className="flex flex-col gap-5 pt-5">
      <h1 className="text-xl font-medium">תפריט שבועי</h1>
      <NewMenuForm suggested={suggested} />
      <ul className="flex flex-col gap-3">
        {(menus ?? []).map((m) => (
          <li key={m.id}>
            <Link href={`/admin/menus/${m.id}`} className={`${card} flex items-center justify-between gap-3 hover:bg-surface-soft`}>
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

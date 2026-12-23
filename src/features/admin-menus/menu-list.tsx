"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { fetchMenusPage } from "@/browser/admin-api";
import { EmptyNote } from "@/components/empty-note";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { NotRefreshedNote } from "@/components/not-refreshed-note";
import { card } from "@/components/ui/admin-classes";
import { adminKeys, MENUS_STALE_MS } from "@/core/admin-queries";
import { formatDeadline, formatFriday } from "@/core/format";
import { adminNoticeText, menuStatusLabel } from "@/i18n/admin-he";
import { NewMenuForm } from "./new-menu-form";

export function MenuList() {
  const query = useQuery({
    queryKey: adminKeys.menus,
    queryFn: ({ signal }) => fetchMenusPage(signal),
    staleTime: MENUS_STALE_MS,
  });
  if (query.isPending) return <LoadingView />;
  if (!query.data) return <LoadError error={query.error} retry={() => void query.refetch()} />;
  const { menus, suggestedFriday } = query.data;

  return (
    <main className="flex flex-col gap-5 pt-5">
      <NotRefreshedNote show={query.isRefetchError} />
      <h1 className="text-xl font-medium">תפריט שבועי</h1>
      <NewMenuForm suggested={suggestedFriday} />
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

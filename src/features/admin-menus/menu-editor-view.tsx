"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchMenuForEditor } from "@/browser/admin-api";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { adminKeys, EDITOR_KEPT_MS } from "@/core/admin-queries";
import { formatFriday } from "@/core/format";
import { isoToIsraelLocal } from "@/core/kitchen-time";
import { editorDishes } from "@/core/menu-editor";
import { adminNoticeText, categoryLabel } from "@/i18n/admin-he";
import { MenuEditor } from "./menu-editor";

export function MenuEditorView({ id, copyFailed }: { id: string; copyFailed: boolean }) {
  // Never refreshed under a form being filled in (staleTime); loaded again
  // when opened later than EDITOR_KEPT_MS after leaving it (gcTime).
  const query = useQuery({
    queryKey: adminKeys.menuEditor(id),
    queryFn: ({ signal }) => fetchMenuForEditor(id, signal),
    staleTime: Infinity,
    gcTime: EDITOR_KEPT_MS,
  });
  if (query.isPending) return <LoadingView />;
  if (query.data === undefined)
    return <LoadError error={query.error} retry={() => void query.refetch()} />;
  if (query.data === null) notFound();
  const { menu, items, dishes, orderCount: orders } = query.data;
  const rows = editorDishes(dishes, items, (c) => categoryLabel[c]);

  return (
    <main className="flex flex-col gap-5 pt-5">
      <div>
        <Link href="/admin/menus" className="text-sm text-ink-muted hover:underline">
          → כל התפריטים
        </Link>
        <h1 className="mt-1 text-xl font-medium">
          תפריט לשישי {formatFriday(menu.friday_date, "he")}
        </h1>
        {Boolean(orders) && (
          <p className="text-sm text-ink-muted">
            {orders} הזמנות כבר התקבלו.{" "}
            <Link href={`/admin?menu=${id}`} className="underline">
              לצפייה
            </Link>
          </p>
        )}
      </div>
      {copyFailed && (
        <p
          role="alert"
          className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink"
        >
          {adminNoticeText.dishesNotCopied}
        </p>
      )}
      <MenuEditor
        menuId={menu.id}
        deadline={isoToIsraelLocal(menu.order_deadline)}
        slots={menu.pickup_slots.join("\n")}
        status={menu.status}
        dishes={rows}
        canDelete={!orders}
      />
    </main>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { EmptyNote } from "@/components/empty-note";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { NotRefreshedNote } from "@/components/not-refreshed-note";
import { pickedMenuId } from "@/core/admin-queries";
import { formatFriday, formatPrice } from "@/core/format";
import { summarizeOrders } from "@/core/order-summary";
import { CookingList } from "./components/cooking-list";
import { FridayPicker } from "./components/friday-picker";
import { NoMenusNote } from "./components/no-menus-note";
import { OrderCard } from "./components/order-card/order-card";
import { Stat } from "./components/stat";
import { useOrdersPage } from "./hooks/use-orders-page";

// Orders for one Friday: the nearest upcoming menu unless ?menu= picks another.
export function AdminOrdersPage() {
  const query = useOrdersPage(pickedMenuId(useSearchParams().get("menu")));
  if (query.isPending) return <LoadingView />;
  if (!query.data) return <LoadError error={query.error} retry={() => void query.refetch()} />;

  const { menus, menuId, orders } = query.data;
  const menu = menus.find((m) => m.id === menuId);
  const summary = summarizeOrders(orders);

  return (
    <main className="flex flex-col gap-5 pt-5">
      <NotRefreshedNote show={query.isRefetchError} />
      {!menu ? (
        <NoMenusNote />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-medium">
              הזמנות לשישי {formatFriday(menu.friday_date, "he")}
            </h1>
            <FridayPicker menus={menus} pickedId={menu.id} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Stat label="הזמנות" value={String(summary.activeCount)} />
            <Stat label="סה״כ הכנסות" value={formatPrice(summary.revenueAgorot, "he")} />
            <Stat label="שולמו" value={String(summary.paidCount)} />
          </div>
          {summary.toCook.length > 0 && <CookingList dishes={summary.toCook} />}
          {orders.length === 0 ? (
            <EmptyNote>עוד אין הזמנות לשישי הזה.</EmptyNote>
          ) : (
            <ul className="flex flex-col gap-3">
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

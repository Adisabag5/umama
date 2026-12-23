"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { fetchOrdersPage } from "@/browser/admin-api";
import { EmptyNote } from "@/components/empty-note";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { NotRefreshedNote } from "@/components/not-refreshed-note";
import { card } from "@/components/ui/admin-classes";
import { adminKeys, ORDERS_STALE_MS } from "@/core/admin-queries";
import { formatFriday, formatPrice } from "@/core/format";
import { summarizeOrders } from "@/core/order-summary";
import { formatIsraeliMobile } from "@/core/phone";
import { orderStatusLabel } from "@/i18n/admin-he";
import { OrderStatusSelect } from "./order-status-select";
import { Stat } from "./stat";

// Orders for one Friday: the nearest upcoming menu unless ?menu= picks another.
export function OrdersView() {
  const picked = useSearchParams().get("menu");
  const query = useQuery({
    queryKey: adminKeys.orders(picked),
    queryFn: ({ signal }) => fetchOrdersPage(picked, signal),
    staleTime: ORDERS_STALE_MS,
  });
  if (query.isPending) return <LoadingView />;
  if (!query.data) return <LoadError error={query.error} retry={() => void query.refetch()} />;
  const { menus, menuId, orders } = query.data;
  const menu = menus.find((m) => m.id === menuId);
  const notRefreshed = <NotRefreshedNote show={query.isRefetchError} />;

  if (!menu) {
    return (
      <main className="flex flex-col gap-5 pt-5">
        {notRefreshed}
        <EmptyNote>
          עוד אין תפריטים.{" "}
          <Link href="/admin/menus" className="underline">
            ליצירת תפריט ראשון
          </Link>
        </EmptyNote>
      </main>
    );
  }

  const summary = summarizeOrders(orders);

  return (
    <main className="flex flex-col gap-5 pt-5">
      {notRefreshed}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium">הזמנות לשישי {formatFriday(menu.friday_date, "he")}</h1>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto text-sm">
          {menus.slice(0, 6).map((m) => (
            <Link
              key={m.id}
              href={`/admin?menu=${m.id}`}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 ${m.id === menu.id ? "bg-accent text-accent-ink" : "hover:bg-surface-soft"}`}
            >
              {formatFriday(m.friday_date, "he")}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="הזמנות" value={String(summary.activeCount)} />
        <Stat label="סה״כ הכנסות" value={formatPrice(summary.revenueAgorot, "he")} />
        <Stat label="שולמו" value={String(summary.paidCount)} />
      </div>

      {summary.toCook.length > 0 && (
        <section className={card}>
          <h2 className="mb-2 font-medium">מה לבשל</h2>
          <ul className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {summary.toCook.map((d) => (
              <li
                key={d.name}
                className="flex justify-between gap-3 border-b border-line py-1 last:border-0"
              >
                <span>{d.name}</span>
                <span className="font-bold">× {d.quantity}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!orders.length ? (
        <EmptyNote>עוד אין הזמנות לשישי הזה.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => (
            <li key={o.id} className={`${card} ${o.status === "cancelled" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    #{o.number} · {o.client_name}
                  </p>
                  <p className="mt-0.5 flex flex-wrap gap-3 text-sm text-ink-muted">
                    <a href={`tel:${o.clients.phone}`} dir="ltr" className="underline">
                      {formatIsraeliMobile(o.clients.phone)}
                    </a>
                    <a
                      href={`https://wa.me/${o.clients.phone.slice(1)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      וואטסאפ
                    </a>
                    <span dir="ltr">איסוף {o.pickup_slot}</span>
                  </p>
                </div>
                <OrderStatusSelect orderId={o.id} status={o.status} />
              </div>
              <ul className="mt-3 text-sm">
                {o.order_items.map((i) => (
                  <li key={i.dish_id}>
                    {i.quantity} × {i.dish_name_he}
                  </li>
                ))}
              </ul>
              {o.client_notes && (
                <p className="mt-2 rounded-lg bg-surface-soft px-3 py-1.5 text-sm">
                  הערות: {o.client_notes}
                </p>
              )}
              <p className="mt-2 flex justify-between text-sm">
                <span className="text-ink-muted">{orderStatusLabel[o.status]}</span>
                <span className="font-bold">{formatPrice(o.total_agorot, "he")}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

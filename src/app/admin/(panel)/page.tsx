import Link from "next/link";
import { requireAdmin } from "@/server/admin/session";
import { orderStatusLabel } from "@/i18n/admin-he";
import type { MenuRow, OrderRow, OrderItemRow, ClientRow } from "@/core/db-types";
import { formatFriday, formatPrice, KITCHEN_TIME_ZONE } from "@/core/format";
import { formatIsraeliMobile } from "@/core/phone";
import { card } from "@/components/ui/admin-classes";
import { OrderStatusSelect } from "@/features/admin-orders/order-status-select";

type OrderWithDetails = OrderRow & {
  clients: Pick<ClientRow, "name" | "phone" | "notes">;
  order_items: Pick<OrderItemRow, "dish_id" | "dish_name_he" | "quantity">[];
};

// Orders for one Friday: the nearest upcoming menu unless ?menu= picks another.
export default async function OrdersPage({ searchParams }: PageProps<"/admin">) {
  const supabase = await requireAdmin();
  const { menu: menuParam } = await searchParams;

  const { data: menus } = await supabase
    .from("menus")
    .select("id, friday_date, status")
    .order("friday_date", { ascending: false })
    .returns<Pick<MenuRow, "id" | "friday_date" | "status">[]>();

  if (!menus?.length) {
    return (
      <Empty>
        עוד אין תפריטים. <Link href="/admin/menus" className="underline">ליצירת תפריט ראשון</Link>
      </Empty>
    );
  }

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: KITCHEN_TIME_ZONE }).format(new Date());
  const upcoming = [...menus].reverse().find((m) => m.friday_date >= today);
  const menu =
    menus.find((m) => m.id === menuParam) ?? upcoming ?? menus[0];

  const { data: orders } = await supabase
    .from("orders")
    .select("*, clients(name, phone, notes), order_items(dish_id, dish_name_he, quantity)")
    .eq("menu_id", menu.id)
    .order("number", { ascending: true })
    .returns<OrderWithDetails[]>();

  const active = (orders ?? []).filter((o) => o.status !== "cancelled");
  const revenue = active.reduce((sum, o) => sum + o.total_agorot, 0);
  const toCook = new Map<string, { name: string; quantity: number }>();
  for (const o of active) {
    for (const i of o.order_items) {
      const row = toCook.get(i.dish_id) ?? { name: i.dish_name_he, quantity: 0 };
      row.quantity += i.quantity;
      toCook.set(i.dish_id, row);
    }
  }

  return (
    <main className="flex flex-col gap-5 pt-5">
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
        <Stat label="הזמנות" value={String(active.length)} />
        <Stat label="סה״כ הכנסות" value={formatPrice(revenue)} />
        <Stat label="שולמו" value={String(active.filter((o) => o.status === "paid" || o.status === "picked_up").length)} />
      </div>

      {toCook.size > 0 && (
        <section className={card}>
          <h2 className="mb-2 font-medium">מה לבשל</h2>
          <ul className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {[...toCook.values()]
              .sort((a, b) => b.quantity - a.quantity)
              .map((d) => (
                <li key={d.name} className="flex justify-between gap-3 border-b border-line py-1 last:border-0">
                  <span>{d.name}</span>
                  <span className="font-bold">× {d.quantity}</span>
                </li>
              ))}
          </ul>
        </section>
      )}

      {!orders?.length ? (
        <Empty>עוד אין הזמנות לשישי הזה.</Empty>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => (
            <li key={o.id} className={`${card} ${o.status === "cancelled" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    #{o.number} · {o.clients.name}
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
                <span className="font-bold">{formatPrice(o.total_agorot)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface-soft px-4 py-3">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 text-xl font-medium">{value}</p>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-center text-ink-muted">{children}</p>;
}

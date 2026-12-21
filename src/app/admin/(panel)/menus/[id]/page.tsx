import Link from "next/link";
import { notFound } from "next/navigation";
import { formatFriday } from "@/core/format";
import { isoToIsraelLocal } from "@/core/kitchen-time";
import { editorDishes } from "@/core/menu-editor";
import { ADMIN_ID } from "@/core/schemas/fields";
import { MenuEditor } from "@/features/admin-menus/menu-editor";
import { adminNoticeText, categoryLabel } from "@/i18n/admin-he";
import { getMenuForEditor } from "@/server/admin/menus";
import { requireAdmin } from "@/server/admin/session";

export default async function MenuPage({ params, searchParams }: PageProps<"/admin/menus/[id]">) {
  const [{ id }, { copy }] = await Promise.all([params, searchParams]);
  await requireAdmin();
  if (!ADMIN_ID.test(id)) notFound();

  const data = await getMenuForEditor(id);
  if (!data) notFound();
  const { menu, items, dishes, orderCount: orders } = data;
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
      {copy === "failed" && (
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

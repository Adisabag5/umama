import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/admin/session";
import { agorotToShekels, isoToIsraelLocal } from "@/core/kitchen-time";
import { categoryLabel } from "@/i18n/admin-he";
import { categories } from "@/server/menu/current-menu";
import type { DishRow, MenuItemRow, MenuRow } from "@/core/db-types";
import { formatFriday } from "@/core/format";
import { MenuEditor, type EditorDish } from "@/features/admin-menus/menu-editor";

export default async function MenuPage({ params }: PageProps<"/admin/menus/[id]">) {
  const { id } = await params;
  const supabase = await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [{ data: menu }, { data: items }, { data: dishes }, { count: orders }] = await Promise.all([
    supabase.from("menus").select("*").eq("id", id).maybeSingle<MenuRow>(),
    supabase.from("menu_items").select("*").eq("menu_id", id).returns<MenuItemRow[]>(),
    supabase
      .from("dishes")
      .select("id, category, name_he, price_agorot, active, sort_order")
      .order("sort_order")
      .returns<Pick<DishRow, "id" | "category" | "name_he" | "price_agorot" | "active" | "sort_order">[]>(),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("menu_id", id),
  ]);
  if (!menu) notFound();

  const onMenu = new Map((items ?? []).map((i) => [i.dish_id, i]));
  // Dishes on this menu first, in menu order; hidden dishes only if already on it.
  const editorDishes: EditorDish[] = (dishes ?? [])
    .filter((d) => d.active || onMenu.has(d.id))
    .map((d) => {
      const item = onMenu.get(d.id);
      return {
        id: d.id,
        group: categoryLabel[d.category],
        groupOrder: categories.indexOf(d.category),
        name: d.name_he,
        hidden: !d.active,
        regularPrice: d.price_agorot,
        checked: Boolean(item),
        order: item?.sort_order ?? 1000 + d.sort_order,
        price: agorotToShekels(item?.price_agorot ?? null),
        limit: item?.portion_limit ? String(item.portion_limit) : "",
      };
    })
    .sort((a, b) => a.groupOrder - b.groupOrder || a.order - b.order);

  return (
    <main className="flex flex-col gap-5 pt-5">
      <div>
        <Link href="/admin/menus" className="text-sm text-ink-muted hover:underline">
          → כל התפריטים
        </Link>
        <h1 className="mt-1 text-xl font-medium">תפריט לשישי {formatFriday(menu.friday_date, "he")}</h1>
        {Boolean(orders) && (
          <p className="text-sm text-ink-muted">
            {orders} הזמנות כבר התקבלו. <Link href={`/admin?menu=${id}`} className="underline">לצפייה</Link>
          </p>
        )}
      </div>
      <MenuEditor
        menuId={menu.id}
        deadline={isoToIsraelLocal(menu.order_deadline)}
        slots={menu.pickup_slots.join("\n")}
        status={menu.status}
        dishes={editorDishes}
        canDelete={!orders}
      />
    </main>
  );
}

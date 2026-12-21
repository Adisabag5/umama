import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/core/format";
import { DISH_CATEGORIES } from "@/core/menu";
import { card, primaryButton } from "@/components/ui/admin-classes";
import { EmptyNote } from "@/components/empty-note";
import { adminNoticeText, categoryLabel } from "@/i18n/admin-he";
import { listDishes } from "@/server/admin/dishes";
import { requireAdmin } from "@/server/admin/session";

export default async function DishesPage() {
  await requireAdmin();
  const dishes = await listDishes();

  return (
    <main className="flex flex-col gap-5 pt-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-medium">מנות</h1>
        <Link href="/admin/dishes/new" className={primaryButton}>
          + מנה חדשה
        </Link>
      </div>
      {dishes.length === 0 && <EmptyNote>{adminNoticeText.noDishes}</EmptyNote>}
      {DISH_CATEGORIES.map((category) => {
        const list = dishes.filter((d) => d.category === category);
        if (!list.length) return null;
        return (
          <section key={category}>
            <h2 className="mb-2 text-sm text-ink-muted">{categoryLabel[category]}</h2>
            <ul className="flex flex-col gap-2">
              {list.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/admin/dishes/${d.id}`}
                    className={`${card} flex items-center gap-3 p-2.5 hover:bg-surface-soft ${d.active ? "" : "opacity-60"}`}
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface-soft">
                      {d.photo_url && (
                        <Image
                          src={d.photo_url}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{d.name_he}</p>
                      <p className="truncate text-sm text-ink-muted">{d.note_he}</p>
                    </div>
                    <div className="text-end">
                      <p className="font-medium">{formatPrice(d.price_agorot, "he")}</p>
                      {!d.active && <p className="text-xs text-ink-muted">מוסתרת</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

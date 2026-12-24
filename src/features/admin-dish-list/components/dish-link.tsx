import Image from "next/image";
import Link from "next/link";
import { card } from "@/components/ui/admin-classes";
import type { AdminDishListItem } from "@/core/admin-views";
import { formatPrice } from "@/core/format";

// One dish in the list; opens its editor.
export function DishLink({ dish }: { dish: AdminDishListItem }) {
  return (
    <Link
      href={`/admin/dishes/${dish.id}`}
      className={`${card} flex items-center gap-3 p-2.5 hover:bg-surface-soft ${dish.active ? "" : "opacity-60"}`}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface-soft">
        {dish.photo_url && (
          <Image src={dish.photo_url} alt="" fill sizes="56px" className="object-cover" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{dish.name_he}</p>
        <p className="truncate text-sm text-ink-muted">{dish.note_he}</p>
      </div>
      <div className="text-end">
        <p className="font-medium">{formatPrice(dish.price_agorot, "he")}</p>
        {!dish.active && <p className="text-xs text-ink-muted">מוסתרת</p>}
      </div>
    </Link>
  );
}

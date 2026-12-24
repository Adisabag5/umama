import type { AdminDishListItem } from "@/core/admin-views";
import type { DishCategory } from "@/core/db-types";
import { categoryLabel } from "@/i18n/admin-he";
import { DishLink } from "./dish-link";

type Props = { category: DishCategory; dishes: readonly AdminDishListItem[] };

// The dishes of one group; nothing when it has none.
export function DishGroup({ category, dishes }: Props) {
  const inGroup = dishes.filter((dish) => dish.category === category);
  if (inGroup.length === 0) return null;

  return (
    <section>
      <h2 className="mb-2 text-sm text-ink-muted">{categoryLabel[category]}</h2>
      <ul className="flex flex-col gap-2">
        {inGroup.map((dish) => (
          <li key={dish.id}>
            <DishLink dish={dish} />
          </li>
        ))}
      </ul>
    </section>
  );
}

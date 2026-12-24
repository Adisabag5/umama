import { card } from "@/components/ui/admin-classes";
import type { EditorDish } from "@/core/menu-editor";
import { DishRow } from "./dish-row";
import type { DishRowFields } from "./use-menu-form";

type Props = {
  dishes: readonly EditorDish[];
  count: number; // ticked
  fieldsOf: (dishId: string) => DishRowFields;
};

// Which dishes are on the menu, by group, each with this week's price and limit.
export function DishPicker({ dishes, count, fieldsOf }: Props) {
  const groups = [...new Set(dishes.map((d) => d.group))];

  return (
    <section className={card}>
      <h2 className="font-medium">מנות בתפריט ({count})</h2>
      <p className="mb-3 text-xs text-ink-muted">
        מחיר השבוע ריק = המחיר הרגיל של המנה. מגבלה ריקה = בלי הגבלה.
      </p>
      {groups.map((group) => (
        <div key={group} className="mb-4 last:mb-0">
          <h3 className="mb-1 text-sm text-ink-muted">{group}</h3>
          <ul className="flex flex-col">
            {dishes
              .filter((dish) => dish.group === group)
              .map((dish) => (
                <DishRow key={dish.id} dish={dish} fields={fieldsOf(dish.id)} />
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

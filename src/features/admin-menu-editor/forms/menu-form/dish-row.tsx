import { TICKED } from "@/components/ui/form/checkbox-field";
import { FieldError } from "@/components/ui/form/field-error";
import { formatPrice } from "@/core/format";
import type { EditorDish } from "@/core/menu-editor";
import { SmallNumberField } from "./small-number-field";
import type { DishRowFields } from "./use-menu-form";

// One dish: tick it to put it on the menu, then set this week's price and limit.
export function DishRow({ dish, fields }: { dish: EditorDish; fields: DishRowFields }) {
  const { onMenu, price, limit } = fields;
  const ticked = onMenu.value === TICKED;

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2 last:border-0">
      <label className="flex min-w-40 flex-1 items-center gap-2">
        <input
          type="checkbox"
          name="dish"
          value={dish.id}
          checked={ticked}
          onChange={(e) => onMenu.onChange(e.target.checked ? TICKED : "")}
          className="size-4 accent-accent"
        />
        <span className={ticked ? "" : "text-ink-muted"}>
          {dish.name}
          {dish.hidden && <span className="ms-1 text-xs">(מוסתרת)</span>}
        </span>
      </label>
      <SmallNumberField
        label="מחיר השבוע ₪"
        ariaLabel={`מחיר השבוע, רגיל ${formatPrice(dish.regularPrice, "he")}`}
        placeholder={String(dish.regularPrice / 100)}
        inputMode="decimal"
        width="w-20"
        disabled={!ticked}
        {...price}
      />
      <SmallNumberField
        label="מקסימום"
        placeholder="∞"
        inputMode="numeric"
        width="w-16"
        disabled={!ticked}
        {...limit}
      />
      <div className="w-full">
        {price.error && <FieldError {...price.error} />}
        {limit.error && <FieldError {...limit.error} />}
      </div>
    </li>
  );
}

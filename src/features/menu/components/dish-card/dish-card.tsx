import { isSoldOut, maxPortions } from "@/core/cart";
import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";
import type { MenuDish } from "@/core/menu";
import type { Dictionary } from "@/i18n/dictionaries";
import { DishDetails } from "./dish-details";
import { DishPhoto } from "./dish-photo";
import { QuantityPicker } from "./quantity-picker";

type Props = {
  dish: MenuDish;
  quantity: number; // in the cart
  canOrder: boolean;
  eagerPhoto: boolean; // on screen right away: load it first
  lang: Locale;
  labels: { add: string; about: string };
  t: Dictionary["order"];
  onQuantityChange: (quantity: number) => void;
};

// "3 left" shows from this many portions down.
const FEW_LEFT = 5;

// One dish of the menu.
export function DishCard({
  dish,
  quantity,
  canOrder,
  eagerPhoto,
  lang,
  labels,
  t,
  onQuantityChange,
}: Props) {
  const soldOut = isSoldOut(dish);

  return (
    <li className="overflow-hidden rounded-2xl border border-line bg-surface">
      <DishPhoto
        src={dish.photo}
        alt={dish.name}
        soldOut={soldOut}
        soldOutLabel={t.soldOut}
        eager={eagerPhoto}
      />
      <div className="flex items-center gap-3 px-4 pt-4">
        <div className="flex-1">
          <h3 className="font-medium">{dish.name}</h3>
          <p className="mt-0.5 text-xs text-ink-muted">{dish.note}</p>
          {dish.portionsLeft !== null && !soldOut && dish.portionsLeft <= FEW_LEFT && (
            <p className="mt-1 text-xs text-accent-soft-ink">
              {t.left.replace("{n}", String(dish.portionsLeft))}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="font-bold">{formatPrice(dish.priceAgorot, lang)}</span>
          {canOrder && !soldOut && (
            <QuantityPicker
              dishName={dish.name}
              quantity={quantity}
              max={maxPortions(dish)}
              labels={{ add: labels.add, increase: t.increase, decrease: t.decrease }}
              onChange={onQuantityChange}
            />
          )}
        </div>
      </div>
      <DishDetails label={labels.about} text={dish.description} />
    </li>
  );
}

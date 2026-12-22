import type { AdminEditorDishRow, AdminEditorItem } from "./admin-views";
import type { DishCategory } from "./db-types";
import { agorotToShekels } from "./form-values";
import { DISH_CATEGORIES } from "./menu";

// One row of the weekly menu editor.
export type EditorDish = {
  id: string;
  group: string;
  groupOrder: number;
  name: string;
  hidden: boolean;
  regularPrice: number;
  checked: boolean;
  order: number;
  price: string; // this week's price in shekels, "" = regular
  limit: string; // "" = no limit
};

// Dishes on this menu first, in menu order; hidden dishes only if already on it.
export function editorDishes(
  dishes: readonly AdminEditorDishRow[],
  items: readonly AdminEditorItem[],
  groupLabel: (category: DishCategory) => string,
): EditorDish[] {
  const onMenu = new Map(items.map((i) => [i.dish_id, i]));
  return dishes
    .filter((d) => d.active || onMenu.has(d.id))
    .map((d) => {
      const item = onMenu.get(d.id);
      return {
        id: d.id,
        group: groupLabel(d.category),
        groupOrder: DISH_CATEGORIES.indexOf(d.category),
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
}

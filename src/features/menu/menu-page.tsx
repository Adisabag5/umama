"use client";

import { useRef, useState } from "react";
import { currentOrderAttempt, endOrderAttempt } from "@/browser/order-attempt";
import type { Cart } from "@/core/cart";
import type { DishCategory } from "@/core/db-types";
import type { Locale } from "@/core/locale";
import { DISH_CATEGORIES, type MenuDish } from "@/core/menu";
import type { Dictionary } from "@/i18n/dictionaries";
import { DishCard } from "./components/dish-card/dish-card";
import { GroupTabs } from "./components/group-tabs/group-tabs";
import { OrderBar } from "./components/order-bar";
import { OrderSheet } from "./components/order-sheet/order-sheet";
import { TabPanel } from "./components/tab-panel";
import { useCart } from "./hooks/use-cart";

type Props = {
  lang: Locale;
  menuId: string;
  pickupSlots: string[];
  categories: { id: DishCategory; label: string }[];
  dishes: MenuDish[];
  labels: { groups: string; add: string; about: string; orderBar: string };
  t: Dictionary["order"];
  // False after the deadline: the menu still shows, without add buttons.
  ordersOpen: boolean;
};

const PANEL_ID = "menu-panel";

// The menu: group tabs on top, the selected group's dishes below, the order
// bar once something is in the cart. Only the dish list scrolls.
export function MenuPage({
  lang,
  menuId,
  pickupSlots,
  categories,
  dishes,
  labels,
  t,
  ordersOpen,
}: Props) {
  const [selected, setSelected] = useState<DishCategory>(
    // The page shows the menu only when at least one group has dishes.
    categories[0]?.id ?? DISH_CATEGORIES[0],
  );
  // The open order form's order id; null = the form is closed.
  const [requestId, setRequestId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cart = useCart(menuId, dishes);
  const shown = dishes.filter((d) => d.category === selected);

  function selectGroup(id: DishCategory) {
    setSelected(id);
    panelRef.current?.scrollTo({ top: 0 }); // also when the open tab is tapped again
  }

  function handlePlaced(sent: Cart) {
    endOrderAttempt();
    cart.emptyIfStill(sent);
  }

  return (
    <>
      <GroupTabs
        label={labels.groups}
        categories={categories}
        selected={selected}
        panelId={PANEL_ID}
        onSelect={selectGroup}
      />

      <div className="relative min-h-[75dvh] flex-1">
        <TabPanel
          ref={panelRef}
          id={PANEL_ID}
          labelledBy={`tab-${selected}`}
          roomForBar={cart.count > 0}
        >
          <ul className="flex flex-col gap-4">
            {shown.map((dish, i) => (
              <DishCard
                key={dish.id}
                dish={dish}
                quantity={cart.quantityOf(dish.id)}
                canOrder={ordersOpen}
                eagerPhoto={i === 0}
                lang={lang}
                labels={labels}
                t={t}
                onQuantityChange={(quantity) => cart.setQuantity(dish, quantity)}
              />
            ))}
          </ul>
        </TabPanel>

        {cart.count > 0 && ordersOpen && (
          <OrderBar
            label={labels.orderBar}
            count={cart.count}
            total={cart.total}
            lang={lang}
            onOpen={() => setRequestId(currentOrderAttempt())}
          />
        )}
      </div>

      {requestId && (
        <OrderSheet
          order={{ requestId, menuId, pickupSlots, lines: cart.lines, total: cart.total }}
          lang={lang}
          t={t}
          onClose={() => setRequestId(null)}
          onPlaced={handlePlaced}
        />
      )}
    </>
  );
}

"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { DishCategory as Category } from "@/core/db-types";
import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";
import { DISH_CATEGORIES, MAX_PORTIONS_PER_DISH } from "@/core/menu";
import { currentOrderAttempt, endOrderAttempt } from "@/browser/order-attempt";
import { OrderSheet, type CartLine } from "./order-sheet";

// One dish, already in the page's language.
export type MenuDish = {
  id: string;
  category: Category;
  name: string;
  note: string;
  description: string;
  priceAgorot: number; // for display and the cart total; the server re-prices
  photo: string | null;
  portionsLeft: number | null; // null = no limit
};

type Props = {
  lang: Locale;
  menuId: string;
  pickupSlots: string[];
  categories: { id: Category; label: string }[];
  dishes: MenuDish[];
  labels: { groups: string; add: string; about: string; orderBar: string };
  t: Dictionary["order"];
  // False after the deadline: the menu still shows, without add buttons.
  ordersOpen: boolean;
};

// The menu: group tabs on top, the selected group's dishes below, the order
// bar once something is in the cart. Only the dish list scrolls.
export function MenuBrowser({
  lang,
  menuId,
  pickupSlots,
  categories,
  dishes,
  labels,
  t,
  ordersOpen,
}: Props) {
  const [selected, setSelected] = useState<Category>(
    // The page shows the menu only when at least one group has dishes.
    categories[0]?.id ?? DISH_CATEGORIES[0],
  );
  const [cart, setCart] = useState<Record<string, number>>({});
  // The open order form's order id; null = the form is closed.
  const [requestId, setRequestId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const shown = dishes.filter((d) => d.category === selected);

  const lines: CartLine[] = dishes
    .filter((d) => (cart[d.id] ?? 0) > 0)
    .map((d) => ({
      dishId: d.id,
      name: d.name,
      quantity: cart[d.id] ?? 0,
      priceAgorot: d.priceAgorot,
    }));
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((sum, l) => sum + l.quantity * l.priceAgorot, 0);

  function selectGroup(id: Category) {
    setSelected(id);
    listRef.current?.scrollTo({ top: 0 });
  }

  function change(dish: MenuDish, by: number) {
    const max = Math.min(MAX_PORTIONS_PER_DISH, dish.portionsLeft ?? MAX_PORTIONS_PER_DISH);
    setCart((c) => {
      const next = Math.max(0, Math.min(max, (c[dish.id] ?? 0) + by));
      const rest = { ...c };
      delete rest[dish.id];
      return next === 0 ? rest : { ...rest, [dish.id]: next };
    });
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={labels.groups}
        className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto py-3"
      >
        {categories.map((c) => {
          const active = c.id === selected;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              id={`tab-${c.id}`}
              aria-selected={active}
              aria-controls="menu-panel"
              onClick={() => selectGroup(c.id)}
              className={
                active
                  ? "whitespace-nowrap rounded-full border border-accent bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink"
                  : "whitespace-nowrap rounded-full border border-line bg-surface px-4 py-1.5 text-sm hover:bg-surface-soft"
              }
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="relative min-h-[75dvh] flex-1">
        <div
          ref={listRef}
          id="menu-panel"
          role="tabpanel"
          aria-labelledby={`tab-${selected}`}
          className={`no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain ${count > 0 ? "pb-24" : "pb-6"}`}
        >
          <ul className="flex flex-col gap-4">
            {shown.map((dish, i) => {
              const inCart = cart[dish.id] ?? 0;
              const soldOut = dish.portionsLeft === 0;
              const max = Math.min(
                MAX_PORTIONS_PER_DISH,
                dish.portionsLeft ?? MAX_PORTIONS_PER_DISH,
              );
              return (
                <li
                  key={dish.id}
                  className="overflow-hidden rounded-2xl border border-line bg-surface"
                >
                  <div className="relative aspect-[16/10] bg-surface-soft">
                    {dish.photo && (
                      <Image
                        src={dish.photo}
                        alt={dish.name}
                        fill
                        loading={i === 0 ? "eager" : "lazy"}
                        sizes="(max-width: 448px) 100vw, 448px"
                        className={`object-cover ${soldOut ? "grayscale" : ""}`}
                      />
                    )}
                    {soldOut && (
                      <span className="absolute start-3 top-3 rounded-lg bg-bar px-3 py-1 text-xs font-medium text-bar-ink">
                        {t.soldOut}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 px-4 pt-4">
                    <div className="flex-1">
                      <h3 className="font-medium">{dish.name}</h3>
                      <p className="mt-0.5 text-xs text-ink-muted">{dish.note}</p>
                      {dish.portionsLeft !== null && !soldOut && dish.portionsLeft <= 5 && (
                        <p className="mt-1 text-xs text-accent-soft-ink">
                          {t.left.replace("{n}", String(dish.portionsLeft))}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="font-bold">{formatPrice(dish.priceAgorot, lang)}</span>
                      {ordersOpen &&
                        !soldOut &&
                        (inCart === 0 ? (
                          <button
                            type="button"
                            onClick={() => change(dish, 1)}
                            className="rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink"
                          >
                            {labels.add}
                          </button>
                        ) : (
                          <div className="flex items-center overflow-hidden rounded-lg bg-accent text-accent-ink">
                            <button
                              type="button"
                              aria-label={`${t.decrease}: ${dish.name}`}
                              onClick={() => change(dish, -1)}
                              className="px-3 py-1.5 text-sm font-medium"
                            >
                              −
                            </button>
                            <span
                              aria-live="polite"
                              className="min-w-6 text-center text-sm font-bold"
                            >
                              {inCart}
                            </span>
                            <button
                              type="button"
                              aria-label={`${t.increase}: ${dish.name}`}
                              onClick={() => change(dish, 1)}
                              disabled={inCart >= max}
                              className="px-3 py-1.5 text-sm font-medium disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                  <details className="group mx-4 mt-3 border-t border-line">
                    <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm text-ink-muted [&::-webkit-details-marker]:hidden">
                      {labels.about}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        className="size-4 transition-transform group-open:rotate-180"
                      >
                        <path
                          d="M5 8l5 5 5-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </summary>
                    <p className="pb-4 text-sm leading-relaxed">{dish.description}</p>
                  </details>
                </li>
              );
            })}
          </ul>
        </div>

        {count > 0 && ordersOpen && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3">
            <button
              type="button"
              onClick={() => setRequestId(currentOrderAttempt())}
              className="pointer-events-auto flex w-full items-center justify-between rounded-2xl bg-bar px-5 py-3.5 text-bar-ink shadow-lg"
            >
              <span>
                {labels.orderBar} ({count})
              </span>
              <span className="font-bold">{formatPrice(total, lang)}</span>
            </button>
          </div>
        )}
      </div>

      {requestId && (
        <OrderSheet
          lang={lang}
          requestId={requestId}
          menuId={menuId}
          pickupSlots={pickupSlots}
          lines={lines}
          t={t}
          onClose={() => setRequestId(null)}
          // Empty the cart only if it is still the cart that was ordered.
          onPlaced={(sent) => {
            endOrderAttempt();
            setCart((c) => (sameCart(c, sent) ? {} : c));
          }}
        />
      )}
    </>
  );
}

function sameCart(a: Record<string, number>, b: Record<string, number>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

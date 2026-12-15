"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { DishCategory as Category } from "@/lib/db-types";

// One dish, already in the page's language.
export type MenuDish = {
  id: string;
  category: Category;
  name: string;
  note: string;
  description: string;
  price: string; // already formatted, e.g. "₪45"
  photo: string | null;
};

type Props = {
  categories: { id: Category; label: string }[];
  dishes: MenuDish[];
  labels: {
    groups: string;
    add: string;
    about: string;
  };
  // False after the deadline: the menu still shows, without add buttons.
  ordersOpen: boolean;
};

// The menu: group tabs on top, the selected group's dishes below.
// Only the dish list scrolls. (The cart's order bar arrives in Milestone 5.)
export function MenuBrowser({ categories, dishes, labels, ordersOpen }: Props) {
  const [selected, setSelected] = useState<Category>(categories[0].id);
  const listRef = useRef<HTMLDivElement>(null);
  const shown = dishes.filter((d) => d.category === selected);

  function selectGroup(id: Category) {
    setSelected(id);
    listRef.current?.scrollTo({ top: 0 });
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
          className="no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain pb-6"
        >
          <ul className="flex flex-col gap-4">
            {shown.map((dish, i) => (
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
                    className="object-cover"
                  />
                  )}
                </div>
                <div className="flex items-center gap-3 px-4 pt-4">
                  <div className="flex-1">
                    <h3 className="font-medium">{dish.name}</h3>
                    <p className="mt-0.5 text-xs text-ink-muted">{dish.note}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="font-bold">{dish.price}</span>
                    {ordersOpen && (
                      <button
                        type="button"
                        className="rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink"
                      >
                        {labels.add}
                      </button>
                    )}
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
                  <p className="pb-4 text-sm leading-relaxed">
                    {dish.description}
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </>
  );
}

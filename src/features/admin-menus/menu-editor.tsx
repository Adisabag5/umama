"use client";

import { useActionState, useState, useTransition } from "react";
import { menuErrorText, menuStatusLabel } from "@/i18n/admin-he";
import type { MenuStatus } from "@/core/db-types";
import { formatPrice } from "@/core/format";
import { MENU_STATUSES } from "@/core/menu";
import type { EditorDish } from "@/core/menu-editor";
import { card, inputClass, primaryButton, secondaryButton } from "@/components/ui/admin-classes";
import { deleteMenu, saveMenu, type MenuFormResult } from "./actions";

export function MenuEditor({
  menuId,
  deadline,
  slots,
  status,
  dishes,
  canDelete,
}: {
  menuId: string;
  deadline: string;
  slots: string;
  status: MenuStatus;
  dishes: EditorDish[];
  canDelete: boolean;
}) {
  const [state, action, pending] = useActionState<MenuFormResult, FormData>(
    saveMenu.bind(null, menuId),
    null,
  );
  const [checked, setChecked] = useState(
    () => new Set(dishes.filter((d) => d.checked).map((d) => d.id)),
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  const groups = [...new Set(dishes.map((d) => d.group))];

  return (
    <form action={action} className="flex flex-col gap-5">
      <section className={`${card} grid gap-4 sm:grid-cols-2`}>
        <fieldset className="flex flex-col gap-2 sm:col-span-2">
          <legend className="mb-1.5 text-sm">מצב התפריט</legend>
          <div className="flex flex-wrap gap-2">
            {MENU_STATUSES.map((s) => (
              <label
                key={s}
                className="cursor-pointer rounded-xl border border-line px-3 py-1.5 text-sm has-checked:border-accent has-checked:bg-accent has-checked:text-accent-ink"
              >
                <input
                  type="radio"
                  name="status"
                  value={s}
                  defaultChecked={s === status}
                  className="sr-only"
                />
                {menuStatusLabel[s]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 text-sm">
          ההזמנות נסגרות ב-
          <input
            name="order_deadline"
            type="datetime-local"
            defaultValue={deadline}
            required
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          שעות איסוף (שורה לכל אחת)
          <textarea
            name="pickup_slots"
            defaultValue={slots}
            rows={3}
            dir="ltr"
            className={`${inputClass} text-end`}
          />
        </label>
      </section>

      <section className={card}>
        <h2 className="font-medium">מנות בתפריט ({checked.size})</h2>
        <p className="mb-3 text-xs text-ink-muted">
          מחיר השבוע ריק = המחיר הרגיל של המנה. מגבלה ריקה = בלי הגבלה.
        </p>
        {groups.map((group) => (
          <div key={group} className="mb-4 last:mb-0">
            <h3 className="mb-1 text-sm text-ink-muted">{group}</h3>
            <ul className="flex flex-col">
              {dishes
                .filter((d) => d.group === group)
                .map((d) => {
                  const on = checked.has(d.id);
                  return (
                    <li
                      key={d.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2 last:border-0"
                    >
                      <label className="flex min-w-40 flex-1 items-center gap-2">
                        <input
                          type="checkbox"
                          name="dish"
                          value={d.id}
                          checked={on}
                          onChange={(e) => {
                            const next = new Set(checked);
                            if (e.target.checked) next.add(d.id);
                            else next.delete(d.id);
                            setChecked(next);
                          }}
                          className="size-4 accent-accent"
                        />
                        <span className={on ? "" : "text-ink-muted"}>
                          {d.name}
                          {d.hidden && <span className="ms-1 text-xs">(מוסתרת)</span>}
                        </span>
                      </label>
                      <label className="flex items-center gap-1 text-xs text-ink-muted">
                        מחיר השבוע ₪
                        <input
                          name={`price_${d.id}`}
                          defaultValue={d.price}
                          inputMode="decimal"
                          placeholder={String(d.regularPrice / 100)}
                          aria-label={`מחיר השבוע, רגיל ${formatPrice(d.regularPrice)}`}
                          disabled={!on}
                          className={`${inputClass} w-20 py-1 text-sm`}
                        />
                      </label>
                      <label className="flex items-center gap-1 text-xs text-ink-muted">
                        מקסימום
                        <input
                          name={`limit_${d.id}`}
                          defaultValue={d.limit}
                          inputMode="numeric"
                          placeholder="∞"
                          disabled={!on}
                          className={`${inputClass} w-16 py-1 text-sm`}
                        />
                      </label>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "שומר…" : "שמירה"}
        </button>
        {state && !state.ok && (
          <p role="alert" className="text-sm text-accent-soft-ink">
            {menuErrorText[state.error.code]}
          </p>
        )}
        {state?.ok && !pending && <p className="text-sm text-ink-muted">נשמר ✓</p>}
        {canDelete && (
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (!confirm("למחוק את התפריט? אי אפשר לבטל את זה.")) return;
              startDelete(async () => {
                const r = await deleteMenu(menuId);
                setDeleteError(r.ok ? null : menuErrorText[r.error.code]);
              });
            }}
            className={`${secondaryButton} ms-auto`}
          >
            מחיקת התפריט
          </button>
        )}
        {deleteError && (
          <p role="alert" className="text-sm text-accent-soft-ink">
            {deleteError}
          </p>
        )}
      </div>
    </form>
  );
}

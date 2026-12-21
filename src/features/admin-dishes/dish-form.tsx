"use client";

import { useActionState, useState, useTransition } from "react";
import { categoryLabel, dishErrorText } from "@/i18n/admin-he";
import type { DishRow } from "@/core/db-types";
import { DISH_CATEGORIES } from "@/core/menu";
import type { PublicSupabaseConfig } from "@/core/public-config";
import { card, inputClass, primaryButton, secondaryButton } from "@/components/ui/admin-classes";
import { deleteDish, saveDish, type DishFormResult } from "./actions";
import { PhotoInput } from "./photo-input";
import { TextAreaField } from "./text-area-field";
import { TextField } from "./text-field";

export function DishForm({
  dish,
  justCreated,
  supabaseConfig,
}: {
  dish: DishRow | null;
  justCreated?: boolean;
  supabaseConfig: PublicSupabaseConfig;
}) {
  const [state, action, pending] = useActionState<DishFormResult, FormData>(
    saveDish.bind(null, dish?.id ?? null),
    justCreated ? { ok: true, data: null } : null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  return (
    <form action={action} className="flex flex-col gap-5">
      <section className={`${card} grid gap-4 sm:grid-cols-2`}>
        <TextField label="שם בעברית" name="name_he" value={dish?.name_he} required />
        <TextField
          label="Name in English"
          name="name_en"
          value={dish?.name_en}
          required
          dir="ltr"
        />
        <TextField
          label="שורה קצרה מתחת לשם"
          name="note_he"
          value={dish?.note_he}
          placeholder="למשל: עוף שלם · ל-4 סועדים"
        />
        <TextField label="Short line (English)" name="note_en" value={dish?.note_en} dir="ltr" />
        <TextAreaField label="על המנה" name="description_he" value={dish?.description_he} />
        <TextAreaField
          label="About the dish (English)"
          name="description_en"
          value={dish?.description_en}
          dir="ltr"
        />
      </section>

      <section className={`${card} grid gap-4 sm:grid-cols-3`}>
        <label className="flex flex-col gap-1.5 text-sm">
          קבוצה
          <select name="category" defaultValue={dish?.category ?? "mains"} className={inputClass}>
            {DISH_CATEGORIES.map((g) => (
              <option key={g} value={g}>
                {categoryLabel[g]}
              </option>
            ))}
          </select>
        </label>
        <TextField
          label="מחיר רגיל (₪)"
          name="price"
          value={dish ? String(dish.price_agorot / 100) : ""}
          required
          inputMode="decimal"
        />
        <TextField
          label="סדר בתוך הקבוצה"
          name="sort_order"
          value={String(dish?.sort_order ?? 0)}
          inputMode="numeric"
        />
        <label className="flex items-center gap-2 text-sm sm:col-span-3">
          <input
            name="active"
            type="checkbox"
            defaultChecked={dish?.active ?? true}
            className="size-4 accent-accent"
          />
          מנה פעילה (בלי סימון: מוסתרת מהאתר ומהתפריטים)
        </label>
      </section>

      <section className={card}>
        <PhotoInput initial={dish?.photo_url ?? null} supabaseConfig={supabaseConfig} />
      </section>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "שומר…" : dish ? "שמירה" : "הוספת המנה"}
        </button>
        {state && !state.ok && (
          <p role="alert" className="text-sm text-accent-soft-ink">
            {dishErrorText[state.error.code]}
          </p>
        )}
        {state?.ok && !pending && <p className="text-sm text-ink-muted">נשמר ✓</p>}
        {deleteError && (
          <p role="alert" className="text-sm text-accent-soft-ink">
            {deleteError}
          </p>
        )}
        {dish && (
          <button
            type="button"
            disabled={deleting || pending}
            onClick={() => {
              if (
                !confirm(
                  `למחוק את "${dish.name_he}" לגמרי? המנה תוסר גם מהתפריטים, ואי אפשר לבטל את זה.`,
                )
              )
                return;
              setDeleteError(null);
              startDelete(async () => {
                const r = await deleteDish(dish.id);
                setDeleteError(r.ok ? null : dishErrorText[r.error.code]);
              });
            }}
            className={`${secondaryButton} ms-auto`}
          >
            {deleting ? "מוחק…" : "מחיקת המנה"}
          </button>
        )}
      </div>
    </form>
  );
}

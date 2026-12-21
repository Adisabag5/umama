"use client";

import { useActionState, useState, useTransition } from "react";
import { categoryLabel } from "@/i18n/admin-he";
import type { DishCategory, DishRow } from "@/core/db-types";
import type { PublicSupabaseConfig } from "@/core/public-config";
import { card, inputClass, primaryButton, secondaryButton } from "@/components/ui/admin-classes";
import { deleteDish, saveDish, type FormState } from "./actions";
import { PhotoInput } from "./photo-input";

const groups = Object.keys(categoryLabel) as DishCategory[];

export function DishForm({
  dish,
  justCreated,
  supabaseConfig,
}: {
  dish: DishRow | null;
  justCreated?: boolean;
  supabaseConfig: PublicSupabaseConfig;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveDish.bind(null, dish?.id ?? null),
    { error: null, saved: justCreated },
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();

  return (
    <form action={action} className="flex flex-col gap-5">
      <section className={`${card} grid gap-4 sm:grid-cols-2`}>
        <Field label="שם בעברית" name="name_he" value={dish?.name_he} required />
        <Field label="Name in English" name="name_en" value={dish?.name_en} required dir="ltr" />
        <Field label="שורה קצרה מתחת לשם" name="note_he" value={dish?.note_he} placeholder="למשל: עוף שלם · ל-4 סועדים" />
        <Field label="Short line (English)" name="note_en" value={dish?.note_en} dir="ltr" />
        <Area label="על המנה" name="description_he" value={dish?.description_he} />
        <Area label="About the dish (English)" name="description_en" value={dish?.description_en} dir="ltr" />
      </section>

      <section className={`${card} grid gap-4 sm:grid-cols-3`}>
        <label className="flex flex-col gap-1.5 text-sm">
          קבוצה
          <select name="category" defaultValue={dish?.category ?? "mains"} className={inputClass}>
            {groups.map((g) => (
              <option key={g} value={g}>
                {categoryLabel[g]}
              </option>
            ))}
          </select>
        </label>
        <Field
          label="מחיר רגיל (₪)"
          name="price"
          value={dish ? String(dish.price_agorot / 100) : ""}
          required
          inputMode="decimal"
        />
        <Field
          label="סדר בתוך הקבוצה"
          name="sort_order"
          value={String(dish?.sort_order ?? 0)}
          inputMode="numeric"
        />
        <label className="flex items-center gap-2 text-sm sm:col-span-3">
          <input name="active" type="checkbox" defaultChecked={dish?.active ?? true} className="size-4 accent-accent" />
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
        {state.error && <p role="alert" className="text-sm text-accent-soft-ink">{state.error}</p>}
        {state.saved && !state.error && !pending && <p className="text-sm text-ink-muted">נשמר ✓</p>}
        {deleteError && <p role="alert" className="text-sm text-accent-soft-ink">{deleteError}</p>}
        {dish && (
          <button
            type="button"
            disabled={deleting || pending}
            onClick={() => {
              if (!confirm(`למחוק את "${dish.name_he}" לגמרי? המנה תוסר גם מהתפריטים, ואי אפשר לבטל את זה.`)) return;
              setDeleteError(null);
              startDelete(async () => setDeleteError((await deleteDish(dish.id)).error));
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

function Field({
  label,
  name,
  value,
  dir,
  ...rest
}: { label: string; name: string; value?: string; dir?: "ltr" } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-sm" dir={dir}>
      {label}
      <input name={name} defaultValue={value ?? ""} className={inputClass} {...rest} />
    </label>
  );
}

function Area({ label, name, value, dir }: { label: string; name: string; value?: string; dir?: "ltr" }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm" dir={dir}>
      {label}
      <textarea name={name} defaultValue={value ?? ""} rows={4} className={inputClass} />
    </label>
  );
}

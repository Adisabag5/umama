"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useAdminSave } from "@/components/use-admin-save";
import { FieldError } from "@/components/ui/field-error";
import { useFormErrors } from "@/components/ui/use-form-errors";
import { adminNoticeText, categoryLabel, dishErrorText } from "@/i18n/admin-he";
import type { AdminDishForEdit } from "@/core/admin-views";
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
  dish: AdminDishForEdit | null;
  justCreated?: boolean;
  supabaseConfig: PublicSupabaseConfig;
}) {
  const runSave = useAdminSave();
  const [state, action, pending] = useActionState<DishFormResult, FormData>(
    (prev, form) =>
      runSave(
        () => saveDish(dish?.id ?? null, prev, form),
        (r) => r?.ok === true,
      ),
    justCreated ? { ok: true, data: null } : null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  // A photo still uploading: saving now would save the dish without it.
  const [photoUploading, setPhotoUploading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const f = useFormErrors(state, dishErrorText, formRef);

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(e) => {
        // Enter in a field submits too; never while the photo uploads.
        if (photoUploading) e.preventDefault();
      }}
      className="flex flex-col gap-5"
    >
      <section className={`${card} grid gap-4 sm:grid-cols-2`}>
        <TextField
          label="שם בעברית"
          name="name_he"
          value={f.value("name_he", dish?.name_he)}
          required
          error={f.error("name_he")}
          {...f.field("name_he")}
        />
        <TextField
          label="Name in English"
          name="name_en"
          value={f.value("name_en", dish?.name_en)}
          required
          dir="ltr"
          error={f.error("name_en")}
          {...f.field("name_en")}
        />
        <TextField
          label="שורה קצרה מתחת לשם"
          name="note_he"
          value={f.value("note_he", dish?.note_he)}
          placeholder="למשל: עוף שלם · ל-4 סועדים"
        />
        <TextField
          label="Short line (English)"
          name="note_en"
          value={f.value("note_en", dish?.note_en)}
          dir="ltr"
        />
        <TextAreaField
          label="על המנה"
          name="description_he"
          value={f.value("description_he", dish?.description_he)}
        />
        <TextAreaField
          label="About the dish (English)"
          name="description_en"
          value={f.value("description_en", dish?.description_en)}
          dir="ltr"
        />
      </section>

      <section className={`${card} grid gap-4 sm:grid-cols-3`}>
        <label className="flex flex-col gap-1.5 text-sm">
          קבוצה
          <select
            // A select doesn't take a new defaultValue after React resets the
            // form, so a kept value remounts it.
            key={f.value("category", dish?.category ?? "mains")}
            name="category"
            defaultValue={f.value("category", dish?.category ?? "mains")}
            className={inputClass}
            {...f.field("category")}
          >
            {DISH_CATEGORIES.map((g) => (
              <option key={g} value={g}>
                {categoryLabel[g]}
              </option>
            ))}
          </select>
          <FieldError {...f.error("category")} />
        </label>
        <TextField
          label="מחיר רגיל (₪)"
          name="price"
          value={f.value("price", dish ? String(dish.price_agorot / 100) : "")}
          required
          inputMode="decimal"
          error={f.error("price")}
          {...f.field("price")}
        />
        <TextField
          label="סדר בתוך הקבוצה"
          name="sort_order"
          value={f.value("sort_order", String(dish?.sort_order ?? 0))}
          inputMode="numeric"
          error={f.error("sort_order")}
          {...f.field("sort_order")}
        />
        <label className="flex items-center gap-2 text-sm sm:col-span-3">
          <input
            name="active"
            type="checkbox"
            defaultChecked={f.kept ? f.value("active") === "on" : (dish?.active ?? true)}
            className="size-4 accent-accent"
          />
          מנה פעילה (בלי סימון: מוסתרת מהאתר ומהתפריטים)
        </label>
      </section>

      <section className={card}>
        <PhotoInput
          initial={dish?.photo_url ?? null}
          supabaseConfig={supabaseConfig}
          error={f.error("photo_url")}
          onUploadingChange={setPhotoUploading}
        />
      </section>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur">
        <button type="submit" disabled={pending || photoUploading} className={primaryButton}>
          {pending ? "שומר…" : photoUploading ? "מחכה לתמונה…" : dish ? "שמירה" : "הוספת המנה"}
        </button>
        {(f.general ?? f.hasFieldErrors) && (
          <p role="alert" className="text-sm text-accent-soft-ink">
            {f.general ?? adminNoticeText.fixFields}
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
            disabled={deleting || pending || photoUploading}
            onClick={() => {
              if (
                !confirm(
                  `למחוק את "${dish.name_he}" לגמרי? המנה תוסר גם מהתפריטים, ואי אפשר לבטל את זה.`,
                )
              )
                return;
              setDeleteError(null);
              startDelete(async () => {
                const r = await runSave(
                  () => deleteDish(dish.id),
                  (result) => result.ok,
                );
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

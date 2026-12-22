"use client";

import { useActionState, useRef } from "react";
import { useAdminSave } from "@/components/use-admin-save";
import { inputClass, primaryButton, card } from "@/components/ui/admin-classes";
import { FieldError } from "@/components/ui/field-error";
import { useFormErrors } from "@/components/ui/use-form-errors";
import { menuErrorText } from "@/i18n/admin-he";
import { createMenu, type MenuFormResult } from "./actions";

export function NewMenuForm({ suggested }: { suggested: string }) {
  const runSave = useAdminSave();
  const [state, action, pending] = useActionState<MenuFormResult, FormData>(
    (prev, form) =>
      runSave(
        () => createMenu(prev, form),
        (r) => r?.ok === true,
      ),
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const f = useFormErrors(state, menuErrorText, formRef);
  return (
    <form ref={formRef} action={action} className={`${card} flex flex-col gap-3`}>
      <h2 className="font-medium">תפריט חדש</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          לשישי
          <input
            name="friday_date"
            type="date"
            defaultValue={f.value("friday_date", suggested)}
            required
            className={inputClass}
            {...f.field("friday_date")}
          />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            name="copy"
            type="checkbox"
            defaultChecked={f.kept ? f.value("copy") === "on" : true}
            className="size-4 accent-accent"
          />
          להתחיל מהמנות של התפריט הקודם
        </label>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "רגע…" : "יצירה"}
        </button>
      </div>
      <FieldError {...f.error("friday_date")} />
      <p className="text-xs text-ink-muted">
        נוצר כטיוטה, שלקוחות לא רואים. ההזמנות נסגרות ביום רביעי ב-22:00, ואפשר לשנות את זה בתפריט.
      </p>
      {f.general && (
        <p role="alert" className="text-sm text-accent-soft-ink">
          {f.general}
        </p>
      )}
    </form>
  );
}

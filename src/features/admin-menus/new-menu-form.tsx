"use client";

import { useActionState } from "react";
import { inputClass, primaryButton, card } from "@/components/ui/admin-classes";
import { createMenu, type FormState } from "./actions";

export function NewMenuForm({ suggested }: { suggested: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createMenu, { error: null });
  return (
    <form action={action} className={`${card} flex flex-col gap-3`}>
      <h2 className="font-medium">תפריט חדש</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          לשישי
          <input name="friday_date" type="date" defaultValue={suggested} required className={inputClass} />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input name="copy" type="checkbox" defaultChecked className="size-4 accent-accent" />
          להתחיל מהמנות של התפריט הקודם
        </label>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "רגע…" : "יצירה"}
        </button>
      </div>
      <p className="text-xs text-ink-muted">
        נוצר כטיוטה, שלקוחות לא רואים. ההזמנות נסגרות ביום רביעי ב-22:00, ואפשר לשנות את זה בתפריט.
      </p>
      {state.error && <p role="alert" className="text-sm text-accent-soft-ink">{state.error}</p>}
    </form>
  );
}

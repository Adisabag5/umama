import { card } from "@/components/ui/admin-classes";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/form/checkbox-field";
import { TextField } from "@/components/ui/form/text-field";
import { useNewMenuForm } from "./use-new-menu-form";

export function NewMenuForm({ suggested }: { suggested: string }) {
  const form = useNewMenuForm(suggested);

  return (
    <form {...form.formProps} className={`${card} flex flex-col gap-3`}>
      <h2 className="font-medium">תפריט חדש</h2>
      <fieldset disabled={form.locked} className="flex min-w-0 flex-wrap items-end gap-3">
        <TextField label="לשישי" type="date" size="small" required {...form.field("friday_date")} />
        <div className="pb-2">
          <CheckboxField label="להתחיל מהמנות של התפריט הקודם" {...form.field("copy")} />
        </div>
        <Button type="submit" disabled={form.pending}>
          {form.pending ? "רגע…" : "יצירה"}
        </Button>
      </fieldset>
      <p className="text-xs text-ink-muted">
        נוצר כטיוטה, שלקוחות לא רואים. ההזמנות נסגרות ביום רביעי ב-22:00, ואפשר לשנות את זה בתפריט.
      </p>
      {form.formError && (
        <p role="alert" className="text-sm text-accent-soft-ink">
          {form.formError}
        </p>
      )}
    </form>
  );
}

import { card } from "@/components/ui/admin-classes";
import { FormActions } from "@/components/ui/form/form-actions";
import type { AdminDishForEdit } from "@/core/admin-views";
import { DeleteDishButton } from "@/features/admin-dish-editor/components/delete-dish-button";
import { DishDetails } from "./dish-details";
import { DishTexts } from "./dish-texts";
import { PhotoField } from "./photo-field";
import { useDishForm } from "./use-dish-form";

type Props = {
  dish: AdminDishForEdit | null; // null: a new one
  justCreated?: boolean;
};

export function DishForm({ dish, justCreated = false }: Props) {
  const form = useDishForm(dish, justCreated);
  const idleLabel = dish ? "שמירה" : "הוספת המנה";
  const waitingLabel = form.photo.uploading ? "מחכה לתמונה…" : idleLabel;

  return (
    <form {...form.formProps} className="flex flex-col gap-5">
      <fieldset disabled={form.locked} className="flex min-w-0 flex-col gap-5">
        <DishTexts field={form.field} />
        <DishDetails field={form.field} />
        <section className={card}>
          <PhotoField
            {...form.field("photo_url")}
            uploading={form.photo.uploading}
            failed={form.photo.failed}
            onUpload={form.photo.upload}
            onRemove={form.photo.remove}
          />
        </section>
      </fieldset>
      <FormActions
        submitLabel={form.pending ? "שומר…" : waitingLabel}
        disabled={form.busy}
        error={form.error}
        savedLabel={form.saved ? "נשמר ✓" : undefined}
      >
        {dish && <DeleteDishButton dish={dish} disabled={form.busy} />}
      </FormActions>
    </form>
  );
}

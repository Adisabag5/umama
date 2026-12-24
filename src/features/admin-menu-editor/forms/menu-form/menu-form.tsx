import { card } from "@/components/ui/admin-classes";
import { FormActions } from "@/components/ui/form/form-actions";
import { RadioGroup } from "@/components/ui/form/radio-group";
import { TextAreaField } from "@/components/ui/form/text-area-field";
import { TextField } from "@/components/ui/form/text-field";
import type { AdminEditorMenu } from "@/core/admin-views";
import { MENU_STATUSES } from "@/core/menu";
import type { EditorDish } from "@/core/menu-editor";
import { DeleteMenuButton } from "@/features/admin-menu-editor/components/delete-menu-button";
import { menuStatusLabel } from "@/i18n/admin-he";
import { DishPicker } from "./dish-picker";
import { useMenuForm } from "./use-menu-form";

type Props = {
  menu: AdminEditorMenu;
  dishes: EditorDish[];
  canDelete: boolean;
};

const statusOptions = MENU_STATUSES.map((s) => ({ value: s, label: menuStatusLabel[s] }));

// One Friday's menu: when it's open, pickup times and dishes.
export function MenuForm({ menu, dishes, canDelete }: Props) {
  const form = useMenuForm(menu, dishes);

  return (
    <form {...form.formProps} className="flex flex-col gap-5">
      <section className={`${card} grid gap-4 sm:grid-cols-2`}>
        <div className="sm:col-span-2">
          <RadioGroup
            label="מצב התפריט"
            options={statusOptions}
            size="small"
            {...form.field("status")}
          />
        </div>
        <TextField
          label="ההזמנות נסגרות ב-"
          type="datetime-local"
          size="small"
          required
          {...form.field("order_deadline")}
        />
        <TextAreaField
          label="שעות איסוף (שורה לכל אחת)"
          rows={3}
          dir="ltr"
          align="end"
          size="small"
          resizable
          {...form.field("pickup_slots")}
        />
      </section>
      <DishPicker dishes={dishes} count={form.dishCount} fieldsOf={form.dish} />
      <FormActions
        submitLabel={form.pending ? "שומר…" : "שמירה"}
        disabled={form.pending}
        error={form.error}
        savedLabel={form.saved ? "נשמר ✓" : undefined}
      >
        {canDelete && <DeleteMenuButton menuId={menu.id} disabled={form.pending} />}
      </FormActions>
    </form>
  );
}

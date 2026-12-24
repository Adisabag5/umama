import { card } from "@/components/ui/admin-classes";
import { CheckboxField } from "@/components/ui/form/checkbox-field";
import { SelectField } from "@/components/ui/form/select-field";
import { TextField } from "@/components/ui/form/text-field";
import { DISH_CATEGORIES } from "@/core/menu";
import { categoryLabel } from "@/i18n/admin-he";
import type { DishFieldOf } from "./use-dish-form";

const categoryOptions = DISH_CATEGORIES.map((c) => ({ value: c, label: categoryLabel[c] }));

// Group, price, order in the group, and whether the dish is on the site.
export function DishDetails({ field }: { field: DishFieldOf }) {
  return (
    <section className={`${card} grid gap-4 sm:grid-cols-3`}>
      <SelectField label="קבוצה" options={categoryOptions} size="small" {...field("category")} />
      <TextField
        label="מחיר רגיל (₪)"
        size="small"
        required
        inputMode="decimal"
        {...field("price")}
      />
      <TextField
        label="סדר בתוך הקבוצה"
        size="small"
        inputMode="numeric"
        {...field("sort_order")}
      />
      <div className="sm:col-span-3">
        <CheckboxField
          label="מנה פעילה (בלי סימון: מוסתרת מהאתר ומהתפריטים)"
          {...field("active")}
        />
      </div>
    </section>
  );
}

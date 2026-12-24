import { card } from "@/components/ui/admin-classes";
import { TextAreaField } from "@/components/ui/form/text-area-field";
import { TextField } from "@/components/ui/form/text-field";
import type { DishFieldOf } from "./use-dish-form";

// What clients read about the dish, in both languages.
export function DishTexts({ field }: { field: DishFieldOf }) {
  return (
    <section className={`${card} grid gap-4 sm:grid-cols-2`}>
      <TextField label="שם בעברית" size="small" required {...field("name_he")} />
      <TextField
        label="Name in English"
        size="small"
        fieldDir="ltr"
        required
        {...field("name_en")}
      />
      <TextField
        label="שורה קצרה מתחת לשם"
        size="small"
        placeholder="למשל: עוף שלם · ל-4 סועדים"
        {...field("note_he")}
      />
      <TextField label="Short line (English)" size="small" fieldDir="ltr" {...field("note_en")} />
      <TextAreaField label="על המנה" size="small" rows={4} resizable {...field("description_he")} />
      <TextAreaField
        label="About the dish (English)"
        size="small"
        fieldDir="ltr"
        rows={4}
        resizable
        {...field("description_en")}
      />
    </section>
  );
}

import { TICKED } from "@/components/ui/form/checkbox-field";
import { useAdminForm } from "@/components/use-admin-form";
import type { AdminEditorMenu } from "@/core/admin-views";
import type { EditorDish } from "@/core/menu-editor";
import { menuChanged } from "@/core/menu-rules";
import { saveMenu } from "@/features/admin-menu-editor/actions";
import { dishFields, menuDraft } from "@/features/admin-menu-editor/utils/menu-draft";
import { menuErrorText } from "@/i18n/admin-he";

export function useMenuForm(menu: AdminEditorMenu, dishes: readonly EditorDish[]) {
  const form = useAdminForm({
    initial: menuDraft(menu, dishes),
    send: (data) => saveMenu(menu.id, data),
    errorText: menuErrorText,
    changed: menuChanged,
  });

  return {
    ...form,
    // The fields of one dish's row.
    dish: (dishId: string) => {
      const names = dishFields(dishId);
      return {
        onMenu: form.field(names.onMenu),
        price: form.field(names.price),
        limit: form.field(names.limit),
      };
    },
    dishCount: dishes.filter((d) => form.draft[dishFields(d.id).onMenu] === TICKED).length,
  };
}

export type DishRowFields = ReturnType<ReturnType<typeof useMenuForm>["dish"]>;

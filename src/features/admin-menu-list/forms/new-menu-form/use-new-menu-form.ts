import { TICKED } from "@/components/ui/form/checkbox-field";
import { useAdminForm } from "@/components/use-admin-form";
import { createMenu } from "@/features/admin-menu-list/actions";
import { menuErrorText } from "@/i18n/admin-he";

export function useNewMenuForm(suggestedFriday: string) {
  return useAdminForm({
    initial: { friday_date: suggestedFriday, copy: TICKED },
    send: createMenu,
    errorText: menuErrorText,
    creates: true,
  });
}

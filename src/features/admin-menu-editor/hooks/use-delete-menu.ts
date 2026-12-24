import { useAdminMutation } from "@/components/use-admin-mutation";
import { deleteMenu } from "@/features/admin-menu-editor/actions";
import { adminNoticeText, menuErrorText } from "@/i18n/admin-he";

// Deletes the menu, then the list opens.
export function useDeleteMenu(menuId: string) {
  const deletion = useAdminMutation(() => deleteMenu(menuId));
  const refused = deletion.result?.ok === false ? deletion.result.error.code : null;

  return {
    remove: () => deletion.run(undefined),
    pending: deletion.pending,
    error: deletion.noAnswer
      ? adminNoticeText.deleteNoAnswer
      : (refused && menuErrorText[refused]) || undefined,
  };
}

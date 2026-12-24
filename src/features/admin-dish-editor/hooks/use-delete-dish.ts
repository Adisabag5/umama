import { useAdminMutation } from "@/components/use-admin-mutation";
import { deleteDish } from "@/features/admin-dish-editor/actions";
import { adminNoticeText, dishErrorText } from "@/i18n/admin-he";

// Deletes the dish for good, then the list opens.
export function useDeleteDish(dishId: string) {
  const deletion = useAdminMutation(() => deleteDish(dishId));
  const refused =
    deletion.result?.ok === false ? dishErrorText[deletion.result.error.code] : undefined;

  return {
    remove: () => deletion.run(undefined),
    pending: deletion.pending,
    error: deletion.noAnswer ? adminNoticeText.deleteNoAnswer : refused,
  };
}

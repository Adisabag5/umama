import { DeleteButton } from "@/components/ui/delete-button";
import { useDeleteMenu } from "@/features/admin-menu-editor/hooks/use-delete-menu";

export function DeleteMenuButton({ menuId, disabled }: { menuId: string; disabled: boolean }) {
  const { remove, pending, error } = useDeleteMenu(menuId);

  return (
    <DeleteButton
      label="מחיקת התפריט"
      pendingLabel="מוחק…"
      confirmText="למחוק את התפריט? אי אפשר לבטל את זה."
      pending={pending}
      disabled={disabled}
      error={error}
      onDelete={remove}
    />
  );
}

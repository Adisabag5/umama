import { DeleteButton } from "@/components/ui/delete-button";
import { useDeleteDish } from "@/features/admin-dish-editor/hooks/use-delete-dish";

type Props = { dish: { id: string; name_he: string }; disabled: boolean };

export function DeleteDishButton({ dish, disabled }: Props) {
  const { remove, pending, error } = useDeleteDish(dish.id);

  return (
    <DeleteButton
      label="מחיקת המנה"
      pendingLabel="מוחק…"
      confirmText={`למחוק את "${dish.name_he}" לגמרי? המנה תוסר גם מהתפריטים, ואי אפשר לבטל את זה.`}
      pending={pending}
      disabled={disabled}
      error={error}
      onDelete={remove}
    />
  );
}

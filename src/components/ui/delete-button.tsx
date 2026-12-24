import { Button } from "./button";

type Props = {
  label: string;
  pendingLabel: string;
  confirmText: string;
  pending: boolean;
  disabled?: boolean;
  error?: string;
  onDelete: () => void;
};

// Asks first, then deletes; says when it couldn't. It doesn't know what it deletes.
export function DeleteButton({
  label,
  pendingLabel,
  confirmText,
  pending,
  disabled = false,
  error,
  onDelete,
}: Props) {
  function handleClick() {
    if (confirm(confirmText)) onDelete();
  }

  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-accent-soft-ink">
          {error}
        </p>
      )}
      <div className="ms-auto">
        <Button variant="secondary" disabled={disabled || pending} onClick={handleClick}>
          {pending ? pendingLabel : label}
        </Button>
      </div>
    </>
  );
}

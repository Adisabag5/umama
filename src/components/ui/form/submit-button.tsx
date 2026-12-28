type Props = {
  pending: boolean;
  disabled?: boolean; // there is nothing to send
  pendingLabel: string;
  children: React.ReactNode;
};

// Sends the form; while it sends, it says so and can't be pressed. It sits at
// the bottom of a form that is a flex column.
export function SubmitButton({ pending, disabled = false, pendingLabel, children }: Props) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="mt-auto rounded-2xl bg-bar px-5 py-3.5 font-medium text-bar-ink disabled:opacity-70"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

type Props = {
  title: string;
  backLabel: string;
  backDisabled: boolean;
  onBack: () => void;
};

// The sheet's title and the way back to the menu.
export function SheetHeader({ title, backLabel, backDisabled, onBack }: Props) {
  return (
    <div className="flex shrink-0 items-center justify-between">
      <h2 className="text-xl font-medium">{title}</h2>
      <button
        type="button"
        onClick={onBack}
        disabled={backDisabled}
        className="rounded-lg px-2 py-1 text-sm text-ink-muted hover:bg-surface-soft disabled:opacity-50"
      >
        {backLabel}
      </button>
    </div>
  );
}

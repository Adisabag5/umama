type Props = {
  id: string;
  label: string;
  active: boolean;
  panelId: string;
  onSelect: () => void;
};

export function GroupTab({ id, label, active, panelId, onSelect }: Props) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={active}
      aria-controls={panelId}
      onClick={onSelect}
      className={
        active
          ? "whitespace-nowrap rounded-full border border-accent bg-accent px-4 py-1.5 text-sm font-medium text-accent-ink"
          : "whitespace-nowrap rounded-full border border-line bg-surface px-4 py-1.5 text-sm hover:bg-surface-soft"
      }
    >
      {label}
    </button>
  );
}

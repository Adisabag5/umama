import type { DishCategory } from "@/core/db-types";
import { GroupTab } from "./group-tab";

type Props = {
  label: string;
  categories: { id: DishCategory; label: string }[];
  selected: DishCategory;
  panelId: string;
  onSelect: (id: DishCategory) => void;
};

// The row of menu groups; one is open.
export function GroupTabs({ label, categories, selected, panelId, onSelect }: Props) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto py-3"
    >
      {categories.map((c) => (
        <GroupTab
          key={c.id}
          id={`tab-${c.id}`}
          label={c.label}
          active={c.id === selected}
          panelId={panelId}
          onSelect={() => onSelect(c.id)}
        />
      ))}
    </div>
  );
}

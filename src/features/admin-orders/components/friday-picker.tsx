import Link from "next/link";
import type { AdminMenuChoice } from "@/core/admin-views";
import { formatFriday } from "@/core/format";

const SHOWN = 6;

// The latest Fridays, to see their orders. `menus` is newest first.
export function FridayPicker({ menus, pickedId }: { menus: AdminMenuChoice[]; pickedId: string }) {
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto text-sm">
      {menus.slice(0, SHOWN).map((menu) => (
        <Link
          key={menu.id}
          href={`/admin?menu=${menu.id}`}
          className={`whitespace-nowrap rounded-lg px-2.5 py-1 ${menu.id === pickedId ? "bg-accent text-accent-ink" : "hover:bg-surface-soft"}`}
        >
          {formatFriday(menu.friday_date, "he")}
        </Link>
      ))}
    </nav>
  );
}

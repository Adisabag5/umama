import Link from "next/link";
import type { AdminEditorMenu } from "@/core/admin-views";
import { formatFriday } from "@/core/format";

// Which Friday this is, and a way to its orders once there are any.
export function MenuHeading({ menu, orderCount }: { menu: AdminEditorMenu; orderCount: number }) {
  return (
    <div>
      <Link href="/admin/menus" className="text-sm text-ink-muted hover:underline">
        → כל התפריטים
      </Link>
      <h1 className="mt-1 text-xl font-medium">
        תפריט לשישי {formatFriday(menu.friday_date, "he")}
      </h1>
      {orderCount > 0 && (
        <p className="text-sm text-ink-muted">
          {orderCount} הזמנות כבר התקבלו.{" "}
          <Link href={`/admin?menu=${menu.id}`} className="underline">
            לצפייה
          </Link>
        </p>
      )}
    </div>
  );
}

import Link from "next/link";
import { EmptyNote } from "@/components/empty-note";

export function NoMenusNote() {
  return (
    <EmptyNote>
      עוד אין תפריטים.{" "}
      <Link href="/admin/menus" className="underline">
        ליצירת תפריט ראשון
      </Link>
    </EmptyNote>
  );
}

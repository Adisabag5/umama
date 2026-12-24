"use client";

import { notFound } from "next/navigation";
import { EditorFrame } from "@/components/editor-frame";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { editorDishes } from "@/core/menu-editor";
import { canDeleteMenu } from "@/core/menu-rules";
import { adminNoticeText, categoryLabel } from "@/i18n/admin-he";
import { MenuHeading } from "./components/menu-heading";
import { MenuForm } from "./forms/menu-form/menu-form";
import { useMenu } from "./hooks/use-menu";

// Edits one Friday's menu. `copyFailed`: it was just created, but last week's
// dishes couldn't be copied.
export function AdminMenuEditorPage({ id, copyFailed }: { id: string; copyFailed: boolean }) {
  const query = useMenu(id);
  if (query.isPending) return <LoadingView />;
  if (query.data === undefined)
    return <LoadError error={query.error} retry={() => void query.refetch()} />;
  if (query.data === null) notFound();
  const { menu, items, dishes, orderCount } = query.data;

  return (
    <EditorFrame query={query}>
      <MenuHeading menu={menu} orderCount={orderCount} />
      {copyFailed && (
        <p
          role="alert"
          className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent-soft-ink"
        >
          {adminNoticeText.dishesNotCopied}
        </p>
      )}
      <MenuForm
        menu={menu}
        dishes={editorDishes(dishes, items, (category) => categoryLabel[category])}
        canDelete={canDeleteMenu(orderCount)}
      />
    </EditorFrame>
  );
}

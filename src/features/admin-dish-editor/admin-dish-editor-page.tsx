"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorFrame } from "@/components/editor-frame";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import type { AdminDishForEdit } from "@/core/admin-views";
import { DishForm } from "./forms/dish-form/dish-form";
import { useDish } from "./hooks/use-dish";

type Props = {
  id: string | null; // null: a new dish
  justCreated: boolean;
};

// Adds a dish or edits one.
export function AdminDishEditorPage({ id, justCreated }: Props) {
  const query = useDish(id);
  let dish: AdminDishForEdit | null = null;
  if (id !== null) {
    if (query.isPending) return <LoadingView />;
    if (query.data === undefined)
      return <LoadError error={query.error} retry={() => void query.refetch()} />;
    if (query.data === null) notFound();
    dish = query.data;
  }

  return (
    <EditorFrame query={query}>
      <div>
        <Link href="/admin/dishes" className="text-sm text-ink-muted hover:underline">
          → כל המנות
        </Link>
        <h1 className="mt-1 text-xl font-medium">{dish ? dish.name_he : "מנה חדשה"}</h1>
      </div>
      <DishForm key={dish?.id ?? "new"} dish={dish} justCreated={justCreated} />
    </EditorFrame>
  );
}

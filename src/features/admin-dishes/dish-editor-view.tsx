"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchDish } from "@/browser/admin-api";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { adminKeys, EDITOR_KEPT_MS } from "@/core/admin-queries";
import { DishForm } from "./dish-form";
import { usePhotoStorage } from "./photo-storage";

// "new" adds a dish; an id edits one.
export function DishEditorView({ id, justCreated }: { id: string; justCreated: boolean }) {
  const supabaseConfig = usePhotoStorage();
  const isNew = id === "new";
  // Never refreshed under a form being filled in (staleTime); loaded again
  // when opened later than EDITOR_KEPT_MS after leaving it (gcTime).
  const query = useQuery({
    queryKey: adminKeys.dishEditor(id),
    queryFn: isNew ? skipToken : ({ signal }) => fetchDish(id, signal),
    staleTime: Infinity,
    gcTime: EDITOR_KEPT_MS,
  });
  if (!isNew) {
    if (query.isPending) return <LoadingView />;
    if (query.data === undefined)
      return <LoadError error={query.error} retry={() => void query.refetch()} />;
    if (query.data === null) notFound();
  }
  const dish = query.data ?? null;

  return (
    <main className="flex flex-col gap-5 pt-5">
      <div>
        <Link href="/admin/dishes" className="text-sm text-ink-muted hover:underline">
          → כל המנות
        </Link>
        <h1 className="mt-1 text-xl font-medium">{dish ? dish.name_he : "מנה חדשה"}</h1>
      </div>
      <DishForm
        key={dish?.id ?? "new"}
        dish={dish}
        justCreated={justCreated}
        supabaseConfig={supabaseConfig}
      />
    </main>
  );
}

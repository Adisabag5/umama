"use client";

import { EmptyNote } from "@/components/empty-note";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { NotRefreshedNote } from "@/components/not-refreshed-note";
import { ButtonLink } from "@/components/ui/button";
import { DISH_CATEGORIES } from "@/core/menu";
import { adminNoticeText } from "@/i18n/admin-he";
import { DishGroup } from "./components/dish-group";
import { useDishes } from "./hooks/use-dishes";

// Every dish, by group.
export function AdminDishListPage() {
  const query = useDishes();
  if (query.isPending) return <LoadingView />;
  if (!query.data) return <LoadError error={query.error} retry={() => void query.refetch()} />;
  const dishes = query.data;

  return (
    <main className="flex flex-col gap-5 pt-5">
      <NotRefreshedNote show={query.isRefetchError} />
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-medium">מנות</h1>
        <ButtonLink href="/admin/dishes/new">+ מנה חדשה</ButtonLink>
      </div>
      {dishes.length === 0 && <EmptyNote>{adminNoticeText.noDishes}</EmptyNote>}
      {DISH_CATEGORIES.map((category) => (
        <DishGroup key={category} category={category} dishes={dishes} />
      ))}
    </main>
  );
}

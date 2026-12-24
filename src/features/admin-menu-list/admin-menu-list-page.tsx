"use client";

import { EmptyNote } from "@/components/empty-note";
import { LoadError } from "@/components/load-error";
import { LoadingView } from "@/components/loading-view";
import { NotRefreshedNote } from "@/components/not-refreshed-note";
import { adminNoticeText } from "@/i18n/admin-he";
import { MenuLink } from "./components/menu-link";
import { NewMenuForm } from "./forms/new-menu-form/new-menu-form";
import { useMenusPage } from "./hooks/use-menus-page";

// The weekly menus, and a form to start the next one.
export function AdminMenuListPage() {
  const query = useMenusPage();
  if (query.isPending) return <LoadingView />;
  if (!query.data) return <LoadError error={query.error} retry={() => void query.refetch()} />;
  const { menus, suggestedFriday } = query.data;

  return (
    <main className="flex flex-col gap-5 pt-5">
      <NotRefreshedNote show={query.isRefetchError} />
      <h1 className="text-xl font-medium">תפריט שבועי</h1>
      <NewMenuForm suggested={suggestedFriday} />
      {menus.length === 0 && <EmptyNote>{adminNoticeText.noMenus}</EmptyNote>}
      <ul className="flex flex-col gap-3">
        {menus.map((menu) => (
          <li key={menu.id}>
            <MenuLink menu={menu} />
          </li>
        ))}
      </ul>
    </main>
  );
}

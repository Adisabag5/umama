import type { UseQueryResult } from "@tanstack/react-query";
import { AdminReadFailed } from "@/core/admin-queries";
import { LoadError } from "./load-error";
import { LoadingView } from "./loading-view";
import { heldForm } from "./use-admin-save";

type Props = { query: UseQueryResult; children: React.ReactNode };

// Also after a retry fails with another error: the changes were saved.
const savedNotReloaded = new AdminReadFailed("saved_not_reloaded");

// An edit page. While its form is held (useAdminSave: its data is older than a
// save), loading or an error with a retry takes its place. The form is only
// hidden, not removed: it can't be sent, and what was typed is still there
// afterwards.
export function EditorFrame({ query, children }: Props) {
  const held = heldForm(query);

  return (
    <>
      {held && query.isFetching && <LoadingView />}
      {held && !query.isFetching && (
        <LoadError
          error={held === "saved" ? savedNotReloaded : query.error}
          retry={() => void query.refetch()}
        />
      )}
      <main hidden={held !== null} className="flex flex-col gap-5 pt-5">
        {children}
      </main>
    </>
  );
}

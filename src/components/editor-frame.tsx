import type { UseQueryResult } from "@tanstack/react-query";
import { AdminReadFailed } from "@/core/admin-queries";
import { LoadError } from "./load-error";
import { LoadingView } from "./loading-view";
import { notReadBack } from "./use-admin-save";

type Props = { query: UseQueryResult; children: React.ReactNode };

// Also after a retry fails with another error: the changes were saved.
const savedNotReloaded = new AdminReadFailed("saved_not_reloaded");

// An edit page. When a save couldn't be read back, "saved, but not reloaded"
// takes its place until a retry loads it. The form is only hidden, not removed:
// it can't be sent, and what was typed since the save is still there afterwards.
export function EditorFrame({ query, children }: Props) {
  const blocked = notReadBack(query);

  return (
    <>
      {blocked && query.isFetching && <LoadingView />}
      {blocked && !query.isFetching && (
        <LoadError error={savedNotReloaded} retry={() => void query.refetch()} />
      )}
      <main hidden={blocked} className="flex flex-col gap-5 pt-5">
        {children}
      </main>
    </>
  );
}

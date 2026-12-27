import { useMemo, useState } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { AdminReadFailed } from "@/core/admin-queries";
import { EditingSessionContext } from "./editing-session";
import { LoadError } from "./load-error";
import { LoadingView } from "./loading-view";
import { isHeld } from "./use-admin-save";

type Props = { query: UseQueryResult; children: React.ReactNode };

const savedNotReloaded = new AdminReadFailed("saved_not_reloaded");

// An edit page, and one editing session (it is removed together with its form).
// While its form is held (useAdminSave: its data is older than a save), loading
// or an error with a retry takes its place. The form is only hidden, not
// removed: it can't be sent, and what was typed is still there afterwards.
export function EditorFrame({ query, children }: Props) {
  const held = isHeld(query);
  // A save sent from this form worked, and hasn't been read back. Kept here and
  // not in the shared cache: another form's save must not show as this one's.
  const [savedHere, setSavedHere] = useState(false);
  const [readAt, setReadAt] = useState(query.dataUpdatedAt);
  if (!held && query.dataUpdatedAt !== readAt) {
    setReadAt(query.dataUpdatedAt);
    setSavedHere(false);
  }
  const session = useMemo(() => ({ saved: () => setSavedHere(true) }), []);

  return (
    <EditingSessionContext value={session}>
      {held && query.isFetching && <LoadingView />}
      {held && !query.isFetching && (
        <LoadError
          // Also after a retry fails with another error: the changes were saved.
          error={savedHere ? savedNotReloaded : query.error}
          retry={() => void query.refetch()}
        />
      )}
      <main hidden={held} className="flex flex-col gap-5 pt-5">
        {children}
      </main>
    </EditingSessionContext>
  );
}

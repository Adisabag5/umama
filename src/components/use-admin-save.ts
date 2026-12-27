"use client";

import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { unstable_rethrow } from "next/navigation";
import { useCallback } from "react";
import { adminKeys, AdminReadFailed } from "@/core/admin-queries";

// Runs a Server Action that saves, then refreshes the kept admin data, so
// every page shows the change. Forms on pages that were left stay hidden when
// they are opened again, until they are read again (EditorFrame): what was typed
// in them is kept, for as long as the form itself is (EDITOR_KEPT_MS).
//
// Saved is not the same as read back. After a save the form shows the kept
// copy again, so if that copy couldn't be refreshed the form is hidden behind
// an error with a retry (EditorFrame) until it loads: old values on screen
// would be saved over the new ones. A failed result keeps its form, which shows
// what was typed (useFormDraft).
//
// This refreshes every form, so it says nothing about whose save it was: only
// the form that sent it says "saved" (useEditingSession).
//
// showSaved: puts what was saved into the kept data, for a page that shows it
// directly. It then stays right even if the refresh fails.
export function useAdminSave() {
  const client = useQueryClient();
  return useCallback(
    async <T extends { ok: boolean } | null>(
      save: () => Promise<T>,
      changed: (result: T) => boolean,
      showSaved?: (client: QueryClient) => void,
    ): Promise<T> => {
      let result: T;
      try {
        result = await save();
      } catch (error) {
        // Mark everything old; each page refreshes when it is shown. An action
        // that ends by opening another page (redirect) lands here too: it
        // worked. With no answer, a form that was left shows at once on return,
        // with the warning that nobody knows.
        if (isRedirect(error)) holdLeftForms(client);
        void client.invalidateQueries({ queryKey: adminKeys.all, refetchType: "none" });
        throw error;
      }
      if (changed(result)) {
        // Not when only a part was saved: that form still holds everything that
        // was sent, and must show what went wrong.
        if (result?.ok) holdLeftForms(client);
        if (showSaved) {
          showSaved(client);
          // Not waited for: the page is already right, and waiting would hold
          // up opening another page.
          void client.invalidateQueries({ queryKey: adminKeys.all });
          return result;
        }
        // Waited for, so the form never falls back to its old values.
        await client.invalidateQueries({ queryKey: adminKeys.all });
        if (result?.ok) await holdOldForms(client);
      }
      return result;
    },
    [client],
  );
}

// unstable_rethrow throws only what belongs to Next.
function isRedirect(error: unknown): boolean {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}

// A form is held while the data it starts from is older than a save, its own or
// another form's. This stands in dataUpdatedAt, which only a read that works
// replaces: so it stays held through failed retries.
const HELD = 0;

export function isHeld(query: { data: unknown; dataUpdatedAt: number }): boolean {
  return query.data !== undefined && query.dataUpdatedAt === HELD;
}

function holdLeftForms(client: QueryClient) {
  const left = client.getQueryCache().findAll({ queryKey: adminKeys.editors, type: "inactive" });
  for (const query of left) {
    if (query.state.data !== undefined) query.setState({ dataUpdatedAt: HELD });
  }
}

// Forms still marked old after the refresh: it failed, is waiting for a
// connection, or stopped because the page was left.
async function holdOldForms(client: QueryClient) {
  holdLeftForms(client);
  const old = client.getQueryCache().findAll({
    queryKey: adminKeys.editors,
    type: "active",
    predicate: (q) => q.state.isInvalidated,
  });
  for (const query of old) {
    query.setState({ dataUpdatedAt: HELD });
    // Left and opened again meanwhile: it is being read right now.
    if (query.state.fetchStatus === "fetching") continue;
    await query.cancel({ silent: true });
    query.setState({
      status: "error",
      error: query.state.error ?? new AdminReadFailed("read_failed"),
      fetchStatus: "idle",
    });
  }
}

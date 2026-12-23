"use client";

import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { adminKeys, AdminReadFailed } from "@/core/admin-queries";

// Runs a Server Action that saves, then refreshes the kept admin data, so
// every page shows the change. Forms kept from other pages are dropped rather
// than refreshed: a form doesn't take new values once it is on screen.
//
// Saved is not the same as read back. After a save React resets the form to
// the kept copy, so if that copy couldn't be refreshed the form is replaced by
// "saved, but not reloaded" (LoadError) until it loads: old values on screen
// would be saved over the new ones. A failed result keeps its form, which shows
// what was typed (useFormErrors).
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
      const dropForms = () =>
        client.removeQueries({ queryKey: adminKeys.editors, type: "inactive" });
      let result: T;
      try {
        result = await save();
      } catch (error) {
        // An action that ends by opening another page (redirect) lands here
        // too. Mark everything old; each page refreshes when it is shown.
        dropForms();
        void client.invalidateQueries({ queryKey: adminKeys.all, refetchType: "none" });
        throw error;
      }
      if (changed(result)) {
        dropForms();
        if (showSaved) {
          showSaved(client);
          // Not waited for: the page is already right, and waiting would hold
          // up opening another page.
          void client.invalidateQueries({ queryKey: adminKeys.all });
          return result;
        }
        // Waited for, so the form never falls back to its old values.
        await client.invalidateQueries({ queryKey: adminKeys.all });
        if (result?.ok) await closeOldForms(client);
      }
      return result;
    },
    [client],
  );
}

// Forms still marked old after the refresh: it failed, is waiting for a
// connection, or was dropped because the page was left.
async function closeOldForms(client: QueryClient) {
  const old = client
    .getQueryCache()
    .findAll({ queryKey: adminKeys.editors, predicate: (q) => q.state.isInvalidated });
  await Promise.all(old.map((q) => q.cancel({ silent: true })));
  for (const query of old) {
    if (!query.isActive()) client.removeQueries({ queryKey: query.queryKey, exact: true });
    else {
      query.setState({
        data: undefined,
        dataUpdatedAt: 0,
        status: "error",
        error: new AdminReadFailed("saved_not_reloaded"),
        fetchStatus: "idle",
      });
    }
  }
}

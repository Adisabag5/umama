"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { adminKeys } from "@/core/admin-queries";

// Runs a Server Action that saves, then refreshes the kept admin data, so
// every page shows the change. Forms kept from other pages are dropped rather
// than refreshed: a form doesn't take new values once it is on screen.
export function useAdminSave() {
  const client = useQueryClient();
  return useCallback(
    async <T>(save: () => Promise<T>, changed: (result: T) => boolean): Promise<T> => {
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
        // Waited for, so the form never falls back to its old values.
        await client.invalidateQueries({ queryKey: adminKeys.all });
      }
      return result;
    },
    [client],
  );
}

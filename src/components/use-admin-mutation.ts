import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { useEditingSession } from "@/components/editing-session";
import { useAdminSave } from "@/components/use-admin-save";
import type { ActionResult } from "@/core/action-result";
import { adminKeys } from "@/core/admin-queries";

// The connection dropped or the server broke: nobody knows if it was saved.
class NoAnswerError extends Error {}

type Options<Input, Result> = {
  // Whether this answer means saved data changed. By default: when it worked.
  changed?: (result: Result) => boolean;
  // Puts what was saved straight into the kept data (see useAdminSave).
  showSaved?: (client: QueryClient, input: Input) => void;
  onSaved?: (input: Input) => void;
  // It ended by opening another page, and this one was left. Must be stable.
  onLeft?: () => void;
};

// One admin action that changes something. It ends in one of three ways:
// - result.ok: saved, and the kept admin data is refreshed;
// - result.error: the server refused, with a code;
// - noAnswer: nobody knows. The screen and what was typed stay, and what the
//   page shows is read again: it may have been saved after all.
// An action can also end by opening another page (redirect): it stays pending
// until this page is left.
export function useAdminMutation<Input, T, Code extends string>(
  send: (input: Input) => Promise<ActionResult<T, Code>>,
  { changed = (r) => r.ok, showSaved, onSaved, onLeft }: Options<Input, ActionResult<T, Code>> = {},
) {
  const runSave = useAdminSave();
  const session = useEditingSession();
  const client = useQueryClient();
  const wasLeft = useRef(false); // since the last send
  const redirected = useRef(false);
  const mutation = useMutation({
    // Without this a save made offline waits, and is sent by itself later.
    networkMode: "always",
    onMutate: () => {
      wasLeft.current = false;
    },
    mutationFn: async (input: Input) => {
      try {
        return await runSave(
          async () => {
            const result = await send(input);
            if (result.ok) session.saved();
            return result;
          },
          changed,
          showSaved && ((client) => showSaved(client, input)),
        );
      } catch (error) {
        unstable_rethrow(error); // a redirect is not a failure
        throw new NoAnswerError();
      }
    },
    onSuccess: (result, input) => {
      if (result.ok) onSaved?.(input);
    },
    onError: (error) => {
      const redirect = !(error instanceof NoAnswerError);
      if (redirect && !wasLeft.current) {
        redirected.current = true; // the other page is about to open
        return;
      }
      void client.invalidateQueries({ queryKey: adminKeys.all });
      // The other page opened first. Or this one was left and opened again
      // meanwhile, and then Next opens nothing.
      if (redirect) startAgain();
    },
  });
  const { reset } = mutation;
  const noAnswer = mutation.error instanceof NoAnswerError;
  const leaving = mutation.isError && !noAnswer;

  // Next keeps a page it left, hidden, and shows it again on return: that must
  // be a page where nothing was sent yet. Hiding a page cleans up its effects.
  // Refs, because the redirect can arrive just before or after that, too late
  // for a render.
  const startAgain = useCallback(() => {
    redirected.current = false;
    reset();
    onLeft?.();
  }, [reset, onLeft]);
  useEffect(() => {
    return () => {
      wasLeft.current = true;
      if (redirected.current) startAgain();
    };
  }, [startAgain]);

  return {
    run: mutation.mutate,
    pending: mutation.isPending || leaving,
    // What is being saved right now.
    saving: mutation.isPending ? mutation.variables : undefined,
    result: mutation.data ?? null,
    noAnswer,
  };
}

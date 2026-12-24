import { useEffect, useRef } from "react";
import { useFormDraft, type FieldProps } from "@/components/ui/form/use-form-draft";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import { useAdminMutation } from "@/components/use-admin-mutation";
import type { ActionResult } from "@/core/action-result";
import { adminNoticeText } from "@/i18n/admin-he";

type Options<Draft, T, Code extends string> = {
  // The saved values. Fields nobody touched follow them.
  initial: Draft;
  send: (form: FormData) => Promise<ActionResult<T, Code>>;
  errorText: Record<Code, string>;
  changed?: (result: ActionResult<T, Code>) => boolean;
  // The save adds something new and then opens its page, so what is typed
  // meanwhile would be lost: the fields are locked until it ends.
  creates?: boolean;
  // Opened right after it was created: says "saved" from the start.
  justSaved?: boolean;
};

// What every admin form's hook is built on: the typed values, sending them,
// and how it went. What was typed stays until it is really saved.
export function useAdminForm<Draft extends Record<string, string>, T, Code extends string>({
  initial,
  send,
  errorText,
  changed,
  creates = false,
  justSaved = false,
}: Options<Draft, T, Code>) {
  const formRef = useRef<HTMLFormElement>(null);
  const { draft, dirty, field, sending, saved, reset } = useFormDraft(initial);
  const save = useAdminMutation(({ form }: { form: FormData; draft: Draft }) => send(form), {
    changed,
    onSaved: (sent) => saved(sent.draft),
    onLeft: reset,
  });
  const errors = useFormErrors(save.result, errorText, formRef);
  // About the form as a whole, not about one field.
  const formError = save.noAnswer ? adminNoticeText.noAnswer : errors.general;

  // Locking a field takes the focus out of it. When the form is back after a
  // failure, so is the focus (unless useFormErrors moved it to a field to fix).
  const focused = useRef<HTMLElement | null>(null);
  const locked = creates && save.pending;
  const failed = save.noAnswer || save.result?.ok === false;
  useEffect(() => {
    // Moving focus is a DOM effect outside React (RE-5).
    if (locked || !failed) return;
    if (document.activeElement === document.body) focused.current?.focus();
    focused.current = null;
  }, [locked, failed]);

  return {
    draft,
    field: (name: keyof Draft & string): FieldProps => ({ ...field(name), error: errors.of(name) }),
    pending: save.pending,
    // For the <fieldset disabled> around the fields.
    locked,
    saved: !dirty && !save.pending && !save.noAnswer && (save.result?.ok ?? justSaved),
    formError,
    // For a long form, where the marked field may be out of sight.
    error: formError ?? (errors.hasFieldErrors ? adminNoticeText.fixFields : undefined),
    formProps: {
      ref: formRef,
      onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        // Enter in a field submits too: never twice at once.
        if (save.pending) return;
        // Read before the fields are locked: a disabled field isn't sent.
        const form = new FormData(event.currentTarget);
        if (creates && document.activeElement instanceof HTMLElement) {
          focused.current = document.activeElement;
        }
        sending(draft);
        save.run({ form, draft });
      },
    },
  };
}

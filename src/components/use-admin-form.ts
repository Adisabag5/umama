import { useRef } from "react";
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
  justSaved = false,
}: Options<Draft, T, Code>) {
  const formRef = useRef<HTMLFormElement>(null);
  const { draft, field, saved, reset } = useFormDraft(initial);
  const save = useAdminMutation(({ form }: { form: FormData; draft: Draft }) => send(form), {
    changed,
    onSaved: (sent) => saved(sent.draft),
    onLeft: reset,
  });
  const errors = useFormErrors(save.result, errorText, formRef);
  // About the form as a whole, not about one field.
  const formError = save.noAnswer ? adminNoticeText.noAnswer : errors.general;

  return {
    draft,
    field: (name: keyof Draft & string): FieldProps => ({ ...field(name), error: errors.of(name) }),
    pending: save.pending,
    saved: !save.pending && !save.noAnswer && (save.result?.ok ?? justSaved),
    formError,
    // For a long form, where the marked field may be out of sight.
    error: formError ?? (errors.hasFieldErrors ? adminNoticeText.fixFields : undefined),
    formProps: {
      ref: formRef,
      onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        // Enter in a field submits too: never twice at once.
        if (!save.pending) save.run({ form: new FormData(event.currentTarget), draft });
      },
    },
  };
}

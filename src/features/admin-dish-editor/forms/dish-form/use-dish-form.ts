import { useAdminForm } from "@/components/use-admin-form";
import type { AdminDishForEdit } from "@/core/admin-views";
import { saveDish } from "@/features/admin-dish-editor/actions";
import { usePhotoUpload } from "@/features/admin-dish-editor/hooks/use-photo-upload";
import { dishDraft } from "@/features/admin-dish-editor/utils/dish-draft";
import { dishErrorText } from "@/i18n/admin-he";

// `dish` null: a new one.
export function useDishForm(dish: AdminDishForEdit | null, justCreated: boolean) {
  const form = useAdminForm({
    initial: dishDraft(dish),
    send: (data) => saveDish(dish?.id ?? null, data),
    errorText: dishErrorText,
    creates: dish === null,
    justSaved: justCreated,
  });
  const photo = usePhotoUpload(form.field("photo_url").onChange);

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    // Saving now would save the dish without the photo. (Enter submits too.)
    if (photo.uploading) event.preventDefault();
    else form.formProps.onSubmit(event);
  }

  return {
    ...form,
    photo,
    busy: form.pending || photo.uploading,
    formProps: { ...form.formProps, onSubmit: handleSubmit },
  };
}

export type DishFieldOf = ReturnType<typeof useDishForm>["field"];

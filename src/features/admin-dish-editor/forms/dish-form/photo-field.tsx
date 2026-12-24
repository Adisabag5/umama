import Image from "next/image";
import { secondaryButton } from "@/components/ui/admin-classes";
import { Button } from "@/components/ui/button";
import { errorAttributes, FieldError } from "@/components/ui/form/field-error";
import type { FieldProps } from "@/components/ui/form/use-form-draft";
import { adminNoticeText } from "@/i18n/admin-he";

type Props = Omit<FieldProps, "onChange"> & {
  uploading: boolean;
  failed: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
};

// The dish photo: upload, replace or remove. `value` is its address, "" = none.
export function PhotoField({ name, value, error, uploading, failed, onUpload, onRemove }: Props) {
  function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onUpload(file);
    event.target.value = ""; // so the same file can be picked again
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <span>תמונה</span>
      <input type="hidden" name={name} value={value} />
      <div className="relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-2xl bg-surface-soft">
        {value ? (
          <Image src={value} alt="" fill sizes="320px" className="object-cover" />
        ) : (
          <p className="absolute inset-0 grid place-items-center text-ink-muted">אין תמונה</p>
        )}
        {uploading && (
          <p role="status" className="absolute inset-0 grid place-items-center bg-page/70">
            מעלה…
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <label className={`${secondaryButton} cursor-pointer`}>
          {value ? "החלפת תמונה" : "העלאת תמונה"}
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            className="sr-only"
            onChange={handlePick}
            {...errorAttributes(error)}
          />
        </label>
        {(value || uploading) && (
          <Button variant="secondary" onClick={onRemove}>
            {uploading ? "ביטול ההעלאה" : "הסרה"}
          </Button>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-accent-soft-ink">
          {adminNoticeText.photoUploadFailed}
        </p>
      )}
      {error && <FieldError {...error} />}
      <p className="text-xs text-ink-muted">התמונה נשמרת יחד עם המנה, בלחיצה על שמירה.</p>
    </div>
  );
}

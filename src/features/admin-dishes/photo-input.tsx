"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { shrinkPhoto } from "@/browser/image/shrink";
import { discardDishPhoto, uploadDishPhoto } from "@/browser/supabase/dish-photos";
import type { PublicSupabaseConfig } from "@/core/public-config";
import { secondaryButton } from "@/components/ui/admin-classes";
import { FieldError } from "@/components/ui/field-error";
import { adminNoticeText } from "@/i18n/admin-he";

type UploadStatus = "idle" | "uploading" | "failed";

// The dish photo: upload (shrunk in the browser), replace or remove. The
// photo is saved with the dish; until then it is only in this form.
//
// Races (U-09): each upload gets a number; a result is used only if it is
// still the latest one and the form is still open. Removing the photo or
// leaving the page while an upload runs makes that upload stale, and a
// stale upload's file is deleted again (best effort). While an upload runs,
// the form can't be saved (onUploadingChange).
export function PhotoInput({
  initial,
  supabaseConfig,
  error: fieldError,
  onUploadingChange,
}: {
  initial: string | null;
  supabaseConfig: PublicSupabaseConfig;
  error?: { id: string; text?: string };
  onUploadingChange: (uploading: boolean) => void;
}) {
  const [url, setUrl] = useState(initial ?? "");
  const [status, setStatus] = useState<UploadStatus>("idle");
  const latest = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  // Leaving the page makes any running upload stale.
  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );

  function setUploading(next: UploadStatus) {
    setStatus(next);
    onUploadingChange(next === "uploading");
  }

  async function upload(file: File) {
    const mine = ++latest.current;
    setUploading("uploading");
    try {
      const uploaded = await uploadDishPhoto(supabaseConfig, await shrinkPhoto(file));
      if (mine !== latest.current) {
        void discardDishPhoto(supabaseConfig, uploaded).catch(() => {});
        return;
      }
      setUrl(uploaded);
      setUploading("idle");
    } catch {
      // The error is shown below; nothing is logged from the browser (CA-14).
      if (mine === latest.current) setUploading("failed");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function remove() {
    latest.current += 1; // a running upload is now stale
    setUrl("");
    setUploading("idle");
  }

  const uploading = status === "uploading";

  return (
    <div className="flex flex-col gap-2 text-sm">
      <span>תמונה</span>
      <input type="hidden" name="photo_url" value={url} />
      <div className="relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-2xl bg-surface-soft">
        {url ? (
          <Image src={url} alt="" fill sizes="320px" className="object-cover" />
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
          {url ? "החלפת תמונה" : "העלאת תמונה"}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            disabled={uploading}
            className="sr-only"
            aria-invalid={fieldError?.text ? true : undefined}
            aria-describedby={fieldError?.text ? fieldError.id : undefined}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f); // upload() shows its own errors
            }}
          />
        </label>
        {(url || uploading) && (
          <button type="button" onClick={remove} className={secondaryButton}>
            {uploading ? "ביטול ההעלאה" : "הסרה"}
          </button>
        )}
      </div>
      {status === "failed" && (
        <p role="alert" className="text-accent-soft-ink">
          {adminNoticeText.photoUploadFailed}
        </p>
      )}
      {fieldError && <FieldError {...fieldError} />}
      <p className="text-xs text-ink-muted">התמונה נשמרת יחד עם המנה, בלחיצה על שמירה.</p>
    </div>
  );
}

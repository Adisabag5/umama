"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { browserSupabase } from "@/browser/supabase/client";
import type { PublicSupabaseConfig } from "@/core/public-config";
import { secondaryButton } from "@/components/ui/admin-classes";
import { FieldError } from "@/components/ui/field-error";
import { adminNoticeText } from "@/i18n/admin-he";

// The longest side of an uploaded photo. Phone photos are shrunk in the
// browser before upload: faster for Adi, and lighter for clients on mobile data.
const MAX_SIDE = 1600;

export function PhotoInput({
  initial,
  supabaseConfig,
  error: fieldError,
}: {
  initial: string | null;
  supabaseConfig: PublicSupabaseConfig;
  error?: { id: string; text?: string };
}) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      if (!file.type.startsWith("image/")) throw new Error("not an image");
      const blob = await shrink(file);
      const path = `${crypto.randomUUID()}.jpg`;
      const supabase = browserSupabase(supabaseConfig);
      const { error: upErr } = await supabase.storage
        .from("dish-photos")
        .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (upErr) throw upErr;
      setUrl(supabase.storage.from("dish-photos").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      console.error("photo upload:", e);
      setError(adminNoticeText.photoUploadFailed);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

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
        {busy && <p className="absolute inset-0 grid place-items-center bg-page/70">מעלה…</p>}
      </div>
      <div className="flex gap-2">
        <label className={`${secondaryButton} cursor-pointer`}>
          {url ? "החלפת תמונה" : "העלאת תמונה"}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            disabled={busy}
            aria-invalid={fieldError?.text ? true : undefined}
            aria-describedby={fieldError?.text ? fieldError.id : undefined}
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f); // upload() shows its own errors
            }}
          />
        </label>
        {url && (
          <button type="button" onClick={() => setUrl("")} className={secondaryButton}>
            הסרה
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-accent-soft-ink">
          {error}
        </p>
      )}
      {fieldError && <FieldError {...fieldError} />}
      <p className="text-xs text-ink-muted">התמונה נשמרת יחד עם המנה, בלחיצה על שמירה.</p>
    </div>
  );
}

// Resizes to MAX_SIDE and re-encodes as JPEG. Also turns iPhone HEIC photos
// into JPEG where the browser can read them, and drops location data.
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.85),
  );
}

import "client-only";
import { dishPhotoName } from "@/core/dish-photo";
import type { PublicSupabaseConfig } from "@/core/public-config";
import { browserSupabase } from "./client";

// Uploads a dish photo to the public `dish-photos` bucket as <uuid>.jpg and
// returns its public URL. The server checks the URL again on save (U-04).
export async function uploadDishPhoto(config: PublicSupabaseConfig, photo: Blob): Promise<string> {
  const path = `${crypto.randomUUID()}.jpg`;
  const storage = browserSupabase(config).storage.from("dish-photos");
  const { error } = await storage.upload(path, photo, {
    contentType: "image/jpeg",
    cacheControl: "31536000",
  });
  if (error) throw new Error("upload_failed");
  return storage.getPublicUrl(path).data.publicUrl;
}

// Best effort: removes an uploaded photo nobody will save (replaced or
// removed before the dish was saved). A failure leaves an unused file in the
// bucket, which is harmless (see CLAUDE.md, dish photos).
export async function discardDishPhoto(config: PublicSupabaseConfig, url: string): Promise<void> {
  const name = dishPhotoName(url, config.url);
  if (!name) return;
  await browserSupabase(config).storage.from("dish-photos").remove([name]);
}

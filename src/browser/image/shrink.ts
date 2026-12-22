import "client-only";

// The longest side of an uploaded photo. Phone photos are shrunk in the
// browser before upload: faster for Adi, and lighter for clients on mobile data.
const MAX_SIDE = 1600;

// Resizes to MAX_SIDE and re-encodes as JPEG. Also turns iPhone HEIC photos
// into JPEG where the browser can read them, and drops location data.
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("not_an_image");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode_failed"))), "image/jpeg", 0.85),
  );
}

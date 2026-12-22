// Dish photos uploaded on the admin page live in the public `dish-photos`
// bucket as one file at its top: <supabase>/storage/v1/object/public/dish-photos/<name>
// (uploads are named <uuid>.jpg). This says whether a URL is exactly that.

const BUCKET_PATH = "/storage/v1/object/public/dish-photos/";
// One file name: no folders, no encoded characters, no "..".
const FILE_NAME = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

// The file name of an uploaded dish photo, or null when `url` is anything else.
export function dishPhotoName(url: string, supabaseUrl: string): string | null {
  let photo: URL;
  let storage: URL;
  try {
    photo = new URL(url);
    storage = new URL(supabaseUrl);
  } catch {
    return null;
  }
  if (photo.origin !== storage.origin || photo.search || photo.hash) return null;
  if (photo.username || photo.password) return null;
  if (!photo.pathname.startsWith(BUCKET_PATH)) return null;
  const name = photo.pathname.slice(BUCKET_PATH.length);
  return FILE_NAME.test(name) ? name : null;
}

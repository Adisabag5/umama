import { PhotoStorageProvider } from "@/features/admin-dishes/photo-storage";
import { publicSupabaseConfig } from "@/server/supabase/public";

export default function DishLayout({ children }: LayoutProps<"/admin/dishes/[id]">) {
  return <PhotoStorageProvider config={publicSupabaseConfig()}>{children}</PhotoStorageProvider>;
}

import { HydrationBoundary } from "@tanstack/react-query";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { LoadingView } from "@/components/loading-view";
import { AdminPanelLayout } from "@/features/admin-panel/admin-panel-layout";
import { readFirstLoad } from "@/server/admin/first-load";
import { PICKED_MENU_HEADER } from "@/server/admin/picked-menu";
import { requireAdmin } from "@/server/admin/session";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminPanelLayout>
      <Suspense fallback={<LoadingView />}>
        <FirstLoad>{children}</FirstLoad>
      </Suspense>
    </AdminPanelLayout>
  );
}

// The first load: checks the sign-in and reads the three sections on the
// server, so the page arrives with its data and the other two are ready
// before they are opened. Moving between pages doesn't run this again.
async function FirstLoad({ children }: { children: ReactNode }) {
  const supabase = await requireAdmin();
  const picked = (await headers()).get(PICKED_MENU_HEADER);
  return (
    <HydrationBoundary state={await readFirstLoad(supabase, picked)}>{children}</HydrationBoundary>
  );
}

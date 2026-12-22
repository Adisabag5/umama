import { dehydrate, HydrationBoundary, noop, QueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AdminQueryProvider } from "@/components/admin-query-provider";
import { LoadingView } from "@/components/loading-view";
import { adminKeys } from "@/core/admin-queries";
import { SignOutButton } from "@/features/admin-auth/sign-out-button";
import { listDishes } from "@/server/admin/dishes";
import { getMenusPage } from "@/server/admin/menus";
import { getOrdersPage } from "@/server/admin/orders";
import { requireAdmin } from "@/server/admin/session";

const nav = [
  { href: "/admin", label: "הזמנות" },
  { href: "/admin/menus", label: "תפריט שבועי" },
  { href: "/admin/dishes", label: "מנות" },
];

// The admin frame: top bar with the sections and sign-out. The pages inside
// read their data through TanStack Query (CA-11): kept in the browser, so a
// page already seen shows at once, and refreshed through /api/admin.
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminQueryProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-10">
        <header className="sticky top-0 z-10 -mx-4 flex items-center gap-4 border-b border-line bg-page/95 px-4 py-3 backdrop-blur">
          <Link href="/admin" dir="ltr" className="font-brand text-2xl italic text-accent">
            Umama
          </Link>
          <nav className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm hover:bg-surface-soft"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <SignOutButton />
        </header>
        <Suspense fallback={<LoadingView />}>
          <FirstLoad>{children}</FirstLoad>
        </Suspense>
      </div>
    </AdminQueryProvider>
  );
}

// The first load: checks the sign-in and reads the three sections on the
// server, so the page arrives with its data and the other two are ready
// before they are opened. Moving between pages doesn't run this again. A read
// that fails here is left out, and the browser asks for it itself.
async function FirstLoad({ children }: { children: ReactNode }) {
  const supabase = await requireAdmin();
  const client = new QueryClient();
  await Promise.all([
    client
      .query({ queryKey: adminKeys.orders(null), queryFn: () => getOrdersPage(supabase, null) })
      .catch(noop),
    client.query({ queryKey: adminKeys.menus, queryFn: () => getMenusPage(supabase) }).catch(noop),
    client.query({ queryKey: adminKeys.dishes, queryFn: () => listDishes(supabase) }).catch(noop),
  ]);
  return <HydrationBoundary state={dehydrate(client)}>{children}</HydrationBoundary>;
}

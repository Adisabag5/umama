import Link from "next/link";
import { AdminQueryProvider } from "@/components/admin-query-provider";
import { SignOutButton } from "./components/sign-out-button";

const sections = [
  { href: "/admin", label: "הזמנות" },
  { href: "/admin/menus", label: "תפריט שבועי" },
  { href: "/admin/dishes", label: "מנות" },
];

// The admin frame: top bar with the sections and sign-out, the page below.
// The pages read their data through TanStack Query (CA-11): kept in the
// browser, so a page already seen shows at once, and refreshed via /api/admin.
export function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminQueryProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-10">
        <header className="sticky top-0 z-10 -mx-4 flex items-center gap-4 border-b border-line bg-page/95 px-4 py-3 backdrop-blur">
          <Link href="/admin" dir="ltr" className="font-brand text-2xl italic text-accent">
            Umama
          </Link>
          <nav className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
            {sections.map((section) => (
              <Link
                key={section.href}
                href={section.href}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm hover:bg-surface-soft"
              >
                {section.label}
              </Link>
            ))}
          </nav>
          <SignOutButton />
        </header>
        {children}
      </div>
    </AdminQueryProvider>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/features/admin-auth/actions";

const nav = [
  { href: "/admin", label: "הזמנות" },
  { href: "/admin/menus", label: "תפריט שבועי" },
  { href: "/admin/dishes", label: "מנות" },
];

// The admin frame: top bar with the sections and sign-out. Each page inside
// checks the sign-in itself (requireAdmin), within the Suspense boundary.
export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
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
        <form action={signOut}>
          <button type="submit" className="text-sm text-ink-muted hover:underline">
            יציאה
          </button>
        </form>
      </header>
      <Suspense fallback={<p className="py-10 text-center text-ink-muted">טוען…</p>}>
        {children}
      </Suspense>
    </div>
  );
}

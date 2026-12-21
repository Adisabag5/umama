import type { Metadata } from "next";
import { fraunces, rubik } from "@/styles/fonts";
import "@/styles/globals.css";

// The admin page is Hebrew only (decided 2026-12-15): its own root layout,
// right-to-left, kept out of search engines.
export const metadata: Metadata = {
  title: "Umama · ניהול",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html
      lang="he"
      dir="rtl"
      className={`${rubik.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}

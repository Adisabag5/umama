import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales } from "@/core/locale";
import { refreshSession } from "@/server/supabase/proxy-session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The admin page (Hebrew only, no locale in its address).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return refreshSession(request);
  }

  // Every client page lives under /he or /en. A path without one goes to Hebrew.
  const hasLocale = locales.some(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );
  if (hasLocale) return;

  request.nextUrl.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals, API routes and files with an extension (images, favicon).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};

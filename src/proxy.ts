import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALES } from "@/core/locale";
import { passPickedMenu } from "@/server/admin/picked-menu";
import { refreshSession } from "@/server/supabase/proxy-session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The admin page (Hebrew only, no locale in its address).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    passPickedMenu(request);
    return refreshSession(request);
  }

  // Every client page lives under /he or /en. A path without one goes to Hebrew.
  const hasLocale = LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasLocale) return;

  request.nextUrl.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals, API routes and files with an extension (images, favicon).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};

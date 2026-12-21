import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales } from "@/core/locale";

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

// Keeps Adi's sign-in alive: Supabase renews the session cookie here, once
// per navigation, before the admin page reads it. Every admin page and action
// still checks for itself (requireAdmin); this is the first gate, not the only one.
async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet, headers) {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) {
          response.cookies.set(name, value, options);
        }
        for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not signed in: straight to the sign-in page. (Signed in but not an admin
  // is caught by requireAdmin in the page.)
  if (!user && request.nextUrl.pathname !== "/admin/login") {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    const redirect = NextResponse.redirect(login);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  return response;
}

export const config = {
  // Skip Next internals, API routes and files with an extension (images, favicon).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};

import "server-only";
import type { NextRequest } from "next/server";
import { UUID } from "@/core/schemas/fields";

// The Friday picked in the orders page's address (?menu=), passed from the proxy
// to the panel layout, which reads the first load's data but can't see the address.
export const PICKED_MENU_HEADER = "x-umama-picked-menu";

// Sets or removes it on every admin request, so a visitor can't send their own.
export function passPickedMenu(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const picked = pathname === "/admin" ? searchParams.get("menu") : null;
  if (picked && UUID.test(picked)) request.headers.set(PICKED_MENU_HEADER, picked);
  else request.headers.delete(PICKED_MENU_HEADER);
}

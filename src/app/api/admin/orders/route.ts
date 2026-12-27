import type { NextRequest } from "next/server";
import { pickedMenuId } from "@/core/admin-queries";
import { getOrdersPage } from "@/server/admin/orders";
import { respondToAdmin } from "@/server/admin/respond";

// One Friday's orders; ?menu= picks it, as in the orders page's address.
export function GET(request: NextRequest) {
  const menuId = pickedMenuId(request.nextUrl.searchParams.get("menu"));
  return respondToAdmin((supabase) => getOrdersPage(supabase, menuId));
}

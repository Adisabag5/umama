import { getMenusPage } from "@/server/admin/menus";
import { respondToAdmin } from "@/server/admin/respond";

export function GET() {
  return respondToAdmin(getMenusPage);
}

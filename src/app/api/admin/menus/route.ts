import { getMenusPage } from "@/server/admin/menus/queries";
import { respondToAdmin } from "@/server/admin/respond";

export function GET() {
  return respondToAdmin(getMenusPage);
}

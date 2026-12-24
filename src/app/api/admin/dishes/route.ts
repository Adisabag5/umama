import { listDishes } from "@/server/admin/dishes/queries";
import { respondToAdmin } from "@/server/admin/respond";

export function GET() {
  return respondToAdmin(listDishes);
}

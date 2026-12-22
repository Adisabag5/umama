import { listDishes } from "@/server/admin/dishes";
import { respondToAdmin } from "@/server/admin/respond";

export function GET() {
  return respondToAdmin(listDishes);
}

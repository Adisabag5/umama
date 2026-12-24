import { UUID } from "@/core/schemas/fields";
import { getDish } from "@/server/admin/dishes/queries";
import { respondToAdmin } from "@/server/admin/respond";

export async function GET(_request: Request, { params }: RouteContext<"/api/admin/dishes/[id]">) {
  const { id } = await params;
  return respondToAdmin(async (supabase) => (UUID.test(id) ? getDish(supabase, id) : null));
}

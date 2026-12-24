import { UUID } from "@/core/schemas/fields";
import { getMenuForEditor } from "@/server/admin/menus/queries";
import { respondToAdmin } from "@/server/admin/respond";

export async function GET(_request: Request, { params }: RouteContext<"/api/admin/menus/[id]">) {
  const { id } = await params;
  return respondToAdmin(async (supabase) =>
    UUID.test(id) ? getMenuForEditor(supabase, id) : null,
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AdminDishForEdit } from "@/core/admin-views";
import { UUID } from "@/core/schemas/fields";
import { DishForm } from "@/features/admin-dishes/dish-form";
import { getDish } from "@/server/admin/dishes";
import { requireAdmin } from "@/server/admin/session";
import { publicSupabaseConfig } from "@/server/supabase/public";

// /admin/dishes/new adds a dish; /admin/dishes/<id> edits one.
export default async function DishPage({ params, searchParams }: PageProps<"/admin/dishes/[id]">) {
  const [{ id }, { new: justCreated }] = await Promise.all([params, searchParams]);
  await requireAdmin();

  let dish: AdminDishForEdit | null = null;
  if (id !== "new") {
    if (!UUID.test(id)) notFound();
    dish = await getDish(id);
    if (!dish) notFound();
  }

  return (
    <main className="flex flex-col gap-5 pt-5">
      <div>
        <Link href="/admin/dishes" className="text-sm text-ink-muted hover:underline">
          → כל המנות
        </Link>
        <h1 className="mt-1 text-xl font-medium">{dish ? dish.name_he : "מנה חדשה"}</h1>
      </div>
      <DishForm
        key={dish?.id ?? "new"}
        dish={dish}
        justCreated={justCreated === "1"}
        supabaseConfig={publicSupabaseConfig()}
      />
    </main>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/admin/session";
import type { DishRow } from "@/core/db-types";
import { DishForm } from "@/features/admin-dishes/dish-form";
import { publicSupabaseConfig } from "@/server/supabase/public";

// /admin/dishes/new adds a dish; /admin/dishes/<id> edits one.
export default async function DishPage({ params, searchParams }: PageProps<"/admin/dishes/[id]">) {
  const [{ id }, { new: justCreated }] = await Promise.all([params, searchParams]);
  const supabase = await requireAdmin();

  let dish: DishRow | null = null;
  if (id !== "new") {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const { data } = await supabase.from("dishes").select("*").eq("id", id).maybeSingle<DishRow>();
    if (!data) notFound();
    dish = data;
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

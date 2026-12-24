"use client";

import { use } from "react";
import { AdminDishEditorPage } from "@/features/admin-dish-editor/admin-dish-editor-page";

// /admin/dishes/new adds a dish; /admin/dishes/<id> edits one. A client page
// reading its own params, for the reasons in menus/[id]/page.tsx.
export default function DishRoute({ params, searchParams }: PageProps<"/admin/dishes/[id]">) {
  const { id } = use(params);
  const { new: justCreated } = use(searchParams);
  return <AdminDishEditorPage id={id === "new" ? null : id} justCreated={justCreated === "1"} />;
}

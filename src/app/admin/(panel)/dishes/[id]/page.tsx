"use client";

import { use } from "react";
import { DishEditorView } from "@/features/admin-dishes/dish-editor-view";

// /admin/dishes/new adds a dish; /admin/dishes/<id> edits one. A client page
// reading its own params, for the reasons in menus/[id]/page.tsx.
export default function DishPage({ params, searchParams }: PageProps<"/admin/dishes/[id]">) {
  const { id } = use(params);
  const { new: justCreated } = use(searchParams);
  return <DishEditorView id={id} justCreated={justCreated === "1"} />;
}

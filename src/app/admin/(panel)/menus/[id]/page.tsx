"use client";

import { use } from "react";
import { MenuEditorView } from "@/features/admin-menus/menu-editor-view";

// A client page, so its id is read in the browser and opening it again needs
// no server. The id comes from this page's own params, not useParams(): Next
// keeps left pages mounted, and useParams() there gives the current page's id.
export default function MenuPage({ params, searchParams }: PageProps<"/admin/menus/[id]">) {
  const { id } = use(params);
  const { copy } = use(searchParams);
  return <MenuEditorView id={id} copyFailed={copy === "failed"} />;
}

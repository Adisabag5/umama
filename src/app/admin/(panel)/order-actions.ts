"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/session";
import { orderStatuses } from "@/lib/admin/labels";
import type { OrderStatus } from "@/lib/db-types";

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  if (!orderStatuses.includes(status)) return { ok: false };
  const supabase = await requireAdmin();
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) {
    console.error("setOrderStatus:", error.message);
    return { ok: false };
  }
  revalidatePath("/admin");
  updateTag("menu"); // a cancelled order frees its portions
  return { ok: true };
}

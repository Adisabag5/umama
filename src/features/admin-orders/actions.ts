"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/server/admin/session";
import { orderStatuses } from "@/i18n/admin-he";
import type { OrderStatus } from "@/core/db-types";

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

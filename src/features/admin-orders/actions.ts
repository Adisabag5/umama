"use server";

import { revalidatePath, updateTag } from "next/cache";
import { invalid, type ActionResult } from "@/core/action-result";
import type { OrderStatus } from "@/core/db-types";
import {
  ORDER_STATUS_ERRORS,
  orderStatusSchema,
  type OrderStatusError,
} from "@/core/schemas/admin-order";
import { requireAdmin } from "@/server/admin/session";
import { setOrderStatus as saveOrderStatus } from "@/server/admin/orders";

export async function setOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<ActionResult<null, OrderStatusError>> {
  const supabase = await requireAdmin();
  const parsed = orderStatusSchema.safeParse({ orderId, status });
  if (!parsed.success) return invalid(parsed.error, ORDER_STATUS_ERRORS, "bad_input");

  const result = await saveOrderStatus(supabase, parsed.data.orderId, parsed.data.status);
  if (!result.ok) return result;

  revalidatePath("/admin");
  updateTag("menu"); // a cancelled order frees its portions
  return result;
}

import { z } from "zod";
import { ORDER_STATUSES } from "@/core/menu";
import { adminId } from "./fields";

// sold_out: restoring a cancelled order whose portions were taken meanwhile
// (supabase/migrations/0004). not_found: no order was updated.
export const ORDER_STATUS_ERRORS = ["bad_input", "save_failed", "sold_out", "not_found"] as const;
export type OrderStatusError = (typeof ORDER_STATUS_ERRORS)[number];

export const orderStatusSchema = z.object({
  orderId: adminId("bad_input"),
  status: z.enum(ORDER_STATUSES, "bad_input"),
});

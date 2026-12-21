import { z } from "zod";
import { ORDER_STATUSES } from "../menu";
import { adminId } from "./fields";

export const ORDER_STATUS_ERRORS = ["bad_input", "save_failed"] as const;
export type OrderStatusError = (typeof ORDER_STATUS_ERRORS)[number];

export const orderStatusSchema = z.object({
  orderId: adminId("bad_input"),
  status: z.enum(ORDER_STATUSES, "bad_input"),
});

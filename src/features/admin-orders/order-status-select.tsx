"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import { useAdminSave } from "@/components/use-admin-save";
import { ORDER_STATUSES } from "@/core/menu";
import type { OrderStatus } from "@/core/db-types";
import type { OrderStatusError } from "@/core/schemas/admin-order";
import { orderStatusErrorText, orderStatusLabel } from "@/i18n/admin-he";
import { setOrderStatus } from "./actions";
import { keepOrderStatus } from "./keep-order-status";

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: OrderStatus }) {
  // The picked status while it saves; then whatever the refreshed order says,
  // also when it was changed from another device.
  const [value, showValue] = useOptimistic(status);
  const runSave = useAdminSave();
  const [error, setError] = useState<OrderStatusError | null>(null);
  const [pending, startTransition] = useTransition();
  const errorId = useId();

  function change(next: OrderStatus) {
    setError(null);
    startTransition(async () => {
      showValue(next);
      const r = await runSave(
        () => setOrderStatus(orderId, next),
        (result) => result.ok,
        (client) => keepOrderStatus(client, orderId, next),
      );
      if (!r.ok) setError(r.error.code);
    });
  }

  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="sr-only">סטטוס</span>
      <select
        value={value}
        disabled={pending}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => change(e.target.value as OrderStatus)}
        className="rounded-lg border border-line bg-surface px-2 py-1"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {orderStatusLabel[s]}
          </option>
        ))}
      </select>
      {error && (
        <span id={errorId} role="status" className="max-w-xs text-xs text-accent-soft-ink">
          {orderStatusErrorText[error]}
        </span>
      )}
    </label>
  );
}

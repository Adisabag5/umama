"use client";

import { useState, useTransition } from "react";
import { ORDER_STATUSES } from "@/core/menu";
import { adminNoticeText, orderStatusLabel } from "@/i18n/admin-he";
import type { OrderStatus } from "@/core/db-types";
import { setOrderStatus } from "./actions";

export function OrderStatusSelect({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [value, setValue] = useState(status);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(next: OrderStatus) {
    const before = value;
    setValue(next);
    setFailed(false);
    startTransition(async () => {
      const r = await setOrderStatus(orderId, next);
      if (!r.ok) {
        setValue(before);
        setFailed(true);
      }
    });
  }

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">סטטוס</span>
      <select
        value={value}
        disabled={pending}
        onChange={(e) => change(e.target.value as OrderStatus)}
        className="rounded-lg border border-line bg-surface px-2 py-1"
      >
        {ORDER_STATUSES.map((s) => (
          <option key={s} value={s}>
            {orderStatusLabel[s]}
          </option>
        ))}
      </select>
      {failed && (
        <span className="text-xs text-accent-soft-ink">{adminNoticeText.statusNotSaved}</span>
      )}
    </label>
  );
}

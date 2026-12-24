import { useAdminMutation } from "@/components/use-admin-mutation";
import type { OrderStatus } from "@/core/db-types";
import { setOrderStatus } from "@/features/admin-orders/actions";
import { keepOrderStatus } from "@/features/admin-orders/utils/keep-order-status";
import { adminNoticeText, orderStatusErrorText } from "@/i18n/admin-he";

// Changing an order's status. `saved` is what the kept order says.
export function useOrderStatus(orderId: string, saved: OrderStatus) {
  const change = useAdminMutation((next: OrderStatus) => setOrderStatus(orderId, next), {
    showSaved: (client, next) => keepOrderStatus(client, orderId, next),
  });
  const refused = change.result?.ok === false ? change.result.error.code : null;

  return {
    // The picked status while it saves; then whatever the refreshed order
    // says, also when it was changed from another device.
    status: change.saving ?? saved,
    change: change.run,
    pending: change.pending,
    error: change.noAnswer ? adminNoticeText.noAnswer : refused && orderStatusErrorText[refused],
  };
}

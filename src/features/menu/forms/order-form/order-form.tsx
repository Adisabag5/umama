import { FormError } from "@/components/ui/form/form-error";
import { RadioGroup } from "@/components/ui/form/radio-group";
import { SubmitButton } from "@/components/ui/form/submit-button";
import { TextAreaField } from "@/components/ui/form/text-area-field";
import { TextField } from "@/components/ui/form/text-field";
import { TrapField } from "@/components/ui/form/trap-field";
import type { Cart } from "@/core/cart";
import { formatPrice } from "@/core/format";
import type { Locale } from "@/core/locale";
import { MAX_NAME, MAX_NOTES, MIN_NAME, type PlacedOrder } from "@/core/schemas/place-order";
import { SheetHeader } from "@/features/menu/components/sheet-header";
import type { OrderToPlace } from "@/features/menu/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { OrderHiddenFields } from "./order-hidden-fields";
import { OrderSummary } from "./order-summary";
import { useOrderForm } from "./use-order-form";

type Props = {
  order: OrderToPlace;
  lang: Locale;
  t: Dictionary["order"];
  onClose: () => void;
  onPlaced: (placed: PlacedOrder, sent: Cart) => void;
};

// The order form: what is ordered, who orders and when it is picked up.
export function OrderForm({ order, lang, t, onClose, onPlaced }: Props) {
  const form = useOrderForm(order, onPlaced);
  // Everything in the order sold out or left the menu while the form was open.
  const nothingLeft = order.lines.length === 0;
  const error = form.errorCode ? t.errors[form.errorCode] : undefined;

  return (
    <>
      <SheetHeader
        title={t.title}
        backLabel={t.back}
        backDisabled={form.pending}
        onBack={onClose}
      />
      <form
        {...form.formProps}
        className="no-scrollbar mt-4 flex flex-1 flex-col gap-4 overflow-y-auto pb-4"
      >
        <OrderHiddenFields order={order} lang={lang} />
        <OrderSummary lines={order.lines} total={order.total} totalLabel={t.total} lang={lang} />
        <TextField
          label={t.name}
          placeholder={t.namePlaceholder}
          autoComplete="name"
          required
          minLength={MIN_NAME}
          maxLength={MAX_NAME}
          {...form.field("name")}
        />
        <TextField
          label={t.phone}
          placeholder={t.phonePlaceholder}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          required
          {...form.field("phone")}
        />
        <RadioGroup
          label={t.pickup}
          options={order.pickupSlots.map((slot) => ({ value: slot, label: slot }))}
          optionDir="ltr"
          {...form.field("pickupSlot")}
        />
        <TextAreaField
          label={t.notes}
          placeholder={t.notesPlaceholder}
          rows={2}
          maxLength={MAX_NOTES}
          {...form.field("notes")}
        />
        <TrapField {...form.field("website")} />
        <FormError message={nothingLeft ? t.nothingLeft : error} />
        <SubmitButton pending={form.pending} pendingLabel={t.sending} disabled={nothingLeft}>
          {`${t.submit} · ${formatPrice(order.total, lang)}`}
        </SubmitButton>
      </form>
    </>
  );
}

// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { placeOrder } from "./actions";
import { OrderSheet, type CartLine } from "./order-sheet";

vi.mock("./actions", () => ({ placeOrder: vi.fn() }));
const placeOrderMock = vi.mocked(placeOrder);

const lines: CartLine[] = [
  { dishId: "chicken-id", name: "Chicken", quantity: 2, priceAgorot: 4500 },
  { dishId: "rice-id", name: "Rice", quantity: 1, priceAgorot: 1500 },
];

function renderSheet(pickupSlots = ["12:00–13:00", "13:00–14:00"]) {
  const onClose = vi.fn();
  const onPlaced = vi.fn();
  render(
    <OrderSheet
      lang="en"
      menuId="menu-id"
      pickupSlots={pickupSlots}
      lines={lines}
      t={en.order}
      onClose={onClose}
      onPlaced={onPlaced}
    />,
  );
  return { onClose, onPlaced };
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Name"), "Dana");
  await user.type(screen.getByLabelText("Mobile phone"), "050-123-4567");
}

beforeEach(() => {
  placeOrderMock.mockReset();
});

describe("OrderSheet", () => {
  it("lists the order with its total", () => {
    renderSheet();
    expect(screen.getByText("2 × Chicken")).toBeInTheDocument();
    expect(screen.getByText("₪105")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send order · ₪105" })).toBeInTheDocument();
  });

  it("asks for a pickup time before sending anything", async () => {
    const user = userEvent.setup();
    renderSheet();
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(screen.getByRole("alert")).toHaveTextContent(en.order.errors.bad_pickup_slot);
    expect(placeOrderMock).not.toHaveBeenCalled();
  });

  it("sends dish ids and quantities only — never prices", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({
      ok: true,
      data: { number: 7, totalAgorot: 10500, whatsappUrl: "https://wa.me/972500000000?text=hi" },
    });
    const { onPlaced } = renderSheet();
    await fillIn(user);
    await user.click(screen.getByRole("radio", { name: "13:00–14:00" }));
    await user.type(screen.getByLabelText("Notes (optional)"), "No nuts");
    await user.click(screen.getByRole("button", { name: /Send order/ }));

    expect(placeOrderMock).toHaveBeenCalledWith({
      lang: "en",
      menuId: "menu-id",
      name: "Dana",
      phone: "050-123-4567",
      pickupSlot: "13:00–14:00",
      notes: "No nuts",
      website: "",
      items: [
        { dishId: "chicken-id", quantity: 2 },
        { dishId: "rice-id", quantity: 1 },
      ],
    });
    expect(onPlaced).toHaveBeenCalled();
    expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
    expect(screen.getByText(/Order #7/)).toHaveTextContent("Order #7 · ₪105");
    expect(screen.getByRole("link", { name: en.order.sendWhatsApp })).toHaveAttribute(
      "href",
      "https://wa.me/972500000000?text=hi",
    );
  });

  it("chooses the only pickup time by itself", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({
      ok: true,
      data: { number: 1, totalAgorot: 0, whatsappUrl: null },
    });
    renderSheet(["12:00–13:00"]);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(placeOrderMock).toHaveBeenCalledWith(
      expect.objectContaining({ pickupSlot: "12:00–13:00" }),
    );
    expect(await screen.findByText(en.order.noWhatsApp)).toBeInTheDocument();
  });

  it("shows the server's error in words and keeps what was typed", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({ ok: false, error: { code: "sold_out" } });
    const { onPlaced } = renderSheet(["12:00–13:00"]);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.order.errors.sold_out);
    expect(screen.getByLabelText("Name")).toHaveValue("Dana");
    expect(onPlaced).not.toHaveBeenCalled();
  });

  it("goes back to the menu", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await user.click(screen.getByRole("button", { name: en.order.back }));
    expect(onClose).toHaveBeenCalled();
  });
});

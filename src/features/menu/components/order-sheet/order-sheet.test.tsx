// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cartTotal, type CartLine } from "@/core/cart";
import { placeOrder } from "@/features/menu/actions";
import en from "@/i18n/dictionaries/en.json";
import he from "@/i18n/dictionaries/he.json";
import { OrderSheet } from "./order-sheet";

vi.mock("@/features/menu/actions", () => ({ placeOrder: vi.fn() }));
const placeOrderMock = vi.mocked(placeOrder);

const lines: CartLine[] = [
  { dishId: "chicken-id", name: "Chicken", quantity: 2, priceAgorot: 4500 },
  { dishId: "rice-id", name: "Rice", quantity: 1, priceAgorot: 1500 },
];

const orderFor = (pickupSlots: string[]) => ({
  requestId: "request-id",
  menuId: "menu-id",
  pickupSlots,
  lines,
  total: cartTotal(lines),
});

function renderSheet(pickupSlots = ["12:00–13:00", "13:00–14:00"]) {
  const onClose = vi.fn();
  const onPlaced = vi.fn();
  render(
    <OrderSheet
      order={orderFor(pickupSlots)}
      lang="en"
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

// The fields of the last form sent to the action.
function sentFields() {
  const form = placeOrderMock.mock.lastCall?.[1];
  return form ? [...form.entries()] : [];
}

// An answer the test sends when it wants.
function slowAnswer() {
  let answer: (r: Awaited<ReturnType<typeof placeOrder>>) => void = () => {};
  placeOrderMock.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  return (r: Awaited<ReturnType<typeof placeOrder>>) =>
    act(async () => {
      answer(r);
      await Promise.resolve();
    });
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

  it("sends dish ids and quantities, and the total on screen only to compare", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({
      ok: true,
      data: {
        number: 7,
        totalAgorot: 10500,
        changed: false,
        whatsappUrl: "https://wa.me/972500000000?text=hi",
      },
    });
    const { onPlaced } = renderSheet();
    await fillIn(user);
    await user.click(screen.getByRole("radio", { name: "13:00–14:00" }));
    await user.type(screen.getByLabelText("Notes (optional)"), "No nuts");
    await user.click(screen.getByRole("button", { name: /Send order/ }));

    // The form action gets the form; no dish carries a price.
    expect(sentFields()).toEqual([
      ["lang", "en"],
      ["requestId", "request-id"],
      ["menuId", "menu-id"],
      ["expectedTotal", "10500"],
      ["dish", "chicken-id"],
      ["quantity", "2"],
      ["dish", "rice-id"],
      ["quantity", "1"],
      ["name", "Dana"],
      ["phone", "050-123-4567"],
      ["pickupSlot", "13:00–14:00"],
      ["notes", "No nuts"],
      ["website", ""],
    ]);
    expect(onPlaced).toHaveBeenCalledWith({ "chicken-id": 2, "rice-id": 1 });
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
      data: { number: 1, totalAgorot: 0, changed: false, whatsappUrl: null },
    });
    renderSheet(["12:00–13:00"]);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(sentFields()).toContainEqual(["pickupSlot", "12:00–13:00"]);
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

  it("keeps the chosen pickup time after a failure, and sends it again", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({ ok: false, error: { code: "server_error" } });
    renderSheet();
    await fillIn(user);
    await user.click(screen.getByRole("radio", { name: "13:00–14:00" }));
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    await screen.findByRole("alert");
    expect(screen.getByRole("radio", { name: "13:00–14:00" })).toBeChecked();
    const first = sentFields();

    await user.click(screen.getByRole("button", { name: /Send order/ }));
    await vi.waitFor(() => expect(placeOrderMock).toHaveBeenCalledTimes(2));
    expect(sentFields()).toEqual(first);
    expect(screen.getByRole("alert")).toHaveTextContent(en.order.errors.server_error);
  });

  it("sends the new pickup time when it is changed after a failure", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({ ok: false, error: { code: "server_error" } });
    renderSheet();
    await fillIn(user);
    await user.click(screen.getByRole("radio", { name: "13:00–14:00" }));
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    await screen.findByRole("alert");

    await user.click(screen.getByRole("radio", { name: "12:00–13:00" }));
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    await vi.waitFor(() => expect(placeOrderMock).toHaveBeenCalledTimes(2));
    expect(sentFields().filter(([name]) => name === "pickupSlot")).toEqual([
      ["pickupSlot", "12:00–13:00"],
    ]);
    expect(screen.getByRole("radio", { name: "12:00–13:00" })).toBeChecked();
  });

  it("can't be sent once nothing in it can be ordered any more, and says so", () => {
    render(
      <OrderSheet
        order={{ ...orderFor(["12:00–13:00"]), lines: [], total: 0 }}
        lang="en"
        t={en.order}
        onClose={vi.fn()}
        onPlaced={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: /Send order/ })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(en.order.nothingLeft);
  });

  it("goes back to the menu", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await user.click(screen.getByRole("button", { name: en.order.back }));
    expect(onClose).toHaveBeenCalled();
  });

  describe("while sending (U-12)", () => {
    it("can't be sent twice or closed; shows it is sending", async () => {
      const user = userEvent.setup();
      const answer = slowAnswer();
      const { onClose } = renderSheet(["12:00–13:00"]);
      await fillIn(user);
      await user.click(screen.getByRole("button", { name: /Send order/ }));

      const sending = await screen.findByRole("button", { name: en.order.sending });
      expect(sending).toBeDisabled();
      await user.type(screen.getByLabelText("Name"), "{Enter}");
      expect(placeOrderMock).toHaveBeenCalledTimes(1);
      const back = screen.getByRole("button", { name: en.order.back });
      expect(back).toBeDisabled();
      await user.click(back);
      expect(onClose).not.toHaveBeenCalled();

      await answer({
        ok: true,
        data: { number: 3, totalAgorot: 10500, changed: false, whatsappUrl: null },
      });
      expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
    });

    it("after a failure keeps the form, can be closed, and can be sent again", async () => {
      const user = userEvent.setup();
      const answer = slowAnswer();
      const { onClose, onPlaced } = renderSheet(["12:00–13:00"]);
      await fillIn(user);
      await user.click(screen.getByRole("button", { name: /Send order/ }));
      await answer({ ok: false, error: { code: "server_error" } });

      expect(await screen.findByRole("alert")).toHaveTextContent(en.order.errors.server_error);
      expect(screen.getByLabelText("Name")).toHaveValue("Dana");
      expect(screen.getByLabelText("Mobile phone")).toHaveValue("050-123-4567");
      expect(screen.getByRole("radio", { name: "12:00–13:00" })).toBeChecked();
      expect(onPlaced).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: en.order.back })).toBeEnabled();

      placeOrderMock.mockResolvedValueOnce({
        ok: true,
        data: { number: 4, totalAgorot: 10500, changed: false, whatsappUrl: null },
      });
      await user.click(screen.getByRole("button", { name: /Send order/ }));
      expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
      expect(placeOrderMock).toHaveBeenCalledTimes(2);
      expect(onPlaced).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole("button", { name: en.order.back }));
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("keeps the order when the connection drops, and sends the same one again", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { onPlaced } = renderSheet(["12:00–13:00"]);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(en.order.errors.connection_failed);
    expect(screen.getByLabelText("Name")).toHaveValue("Dana");
    expect(onPlaced).not.toHaveBeenCalled();

    const first = sentFields();
    placeOrderMock.mockResolvedValueOnce({
      ok: true,
      data: { number: 5, totalAgorot: 10500, changed: false, whatsappUrl: null },
    });
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
    expect(sentFields()).toEqual(first);
    expect(screen.queryByText(en.order.savedEarlier)).not.toBeInTheDocument();
  });

  it("says when the saved order is an earlier try without the latest changes", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({
      ok: true,
      data: { number: 5, totalAgorot: 4500, changed: true, whatsappUrl: null },
    });
    renderSheet(["12:00–13:00"]);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(await screen.findByText(en.order.savedEarlier)).toBeInTheDocument();
    expect(screen.getByText(/Order #5/)).toHaveTextContent("Order #5 · ₪45");
  });

  it("keeps showing the last error while the order is sent again", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValueOnce({ ok: false, error: { code: "server_error" } });
    renderSheet(["12:00–13:00"]);
    await fillIn(user);
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    await screen.findByRole("alert");

    const answer = slowAnswer();
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    expect(await screen.findByRole("button", { name: en.order.sending })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(en.order.errors.server_error);
    await answer({ ok: false, error: { code: "sold_out" } });
    expect(screen.getByRole("alert")).toHaveTextContent(en.order.errors.sold_out);
  });

  it("a bot's trap field stays filled after a refusal, so its next try fails too", async () => {
    const user = userEvent.setup();
    placeOrderMock.mockResolvedValue({ ok: false, error: { code: "invalid_order" } });
    renderSheet(["12:00–13:00"]);
    await fillIn(user);
    const trap = screen
      .getAllByRole("textbox", { hidden: true })
      .find((el) => el.getAttribute("name") === "website")!;
    fireEvent.change(trap, { target: { value: "spam" } });
    await user.click(screen.getByRole("button", { name: /Send order/ }));
    await screen.findByRole("alert");
    await user.click(await screen.findByRole("button", { name: /Send order/ }));
    expect(placeOrderMock).toHaveBeenCalledTimes(2);
    expect(sentFields()).toContainEqual(["website", "spam"]);
  });

  it("shows pickup times left to right, whatever the page language", () => {
    renderSheet(["12:00–13:00"]);
    expect(screen.getByText("12:00–13:00")).toHaveAttribute("dir", "ltr");
  });

  it("shows prices the Hebrew way on a Hebrew page (U-17)", () => {
    render(
      <OrderSheet
        order={orderFor(["12:00–13:00"])}
        lang="he"
        t={he.order}
        onClose={vi.fn()}
        onPlaced={vi.fn()}
      />,
    );
    expect(screen.getByText((_, el) => el?.textContent === "90\u00a0₪")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: `${he.order.submit} · 105\u00a0₪` }),
    ).toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQueries } from "@/testing/admin-queries";
import { describe, expect, it, vi } from "vitest";
import { setOrderStatus } from "@/features/admin-orders/actions";
import { OrderStatusSelect } from "./order-status-select";

vi.mock("@/features/admin-orders/actions", () => ({ setOrderStatus: vi.fn() }));
const setOrderStatusMock = vi.mocked(setOrderStatus);

describe("OrderStatusSelect", () => {
  it("says why a cancelled order can't be restored, and keeps it cancelled (U-01)", async () => {
    setOrderStatusMock.mockResolvedValue({ ok: false, error: { code: "sold_out" } });
    const user = userEvent.setup();
    renderWithQueries(<OrderStatusSelect orderId="o1" status="cancelled" />);

    const select = screen.getByRole("combobox", { name: "סטטוס" });
    await user.selectOptions(select, "new");

    expect(await screen.findByText(/המנות של ההזמנה הזאת כבר נמכרו/)).toBeInTheDocument();
    expect(select).toHaveValue("cancelled");
    expect(select).toHaveAccessibleDescription(/המנות של ההזמנה הזאת כבר נמכרו/);
  });

  it("saves a change", async () => {
    setOrderStatusMock.mockResolvedValue({ ok: true, data: null });
    const user = userEvent.setup();
    renderWithQueries(<OrderStatusSelect orderId="o1" status="new" />);
    await user.selectOptions(screen.getByRole("combobox", { name: "סטטוס" }), "paid");
    expect(setOrderStatusMock).toHaveBeenCalledWith("o1", "paid");
    // That the new status stays on screen: admin-orders-page.test.tsx.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("no answer: goes back to the saved status and says nobody knows if it was saved", async () => {
    setOrderStatusMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const user = userEvent.setup();
    renderWithQueries(<OrderStatusSelect orderId="o1" status="new" />);
    const select = screen.getByRole("combobox", { name: "סטטוס" });
    await user.selectOptions(select, "paid");
    expect(await screen.findByText(/לא קיבלנו תשובה/)).toBeInTheDocument();
    expect(select).toHaveValue("new");
    expect(select).toBeEnabled();
  });
});

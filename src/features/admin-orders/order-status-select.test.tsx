// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQueries } from "@/testing/admin-queries";
import { describe, expect, it, vi } from "vitest";
import { setOrderStatus } from "./actions";
import { OrderStatusSelect } from "./order-status-select";

vi.mock("./actions", () => ({ setOrderStatus: vi.fn() }));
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
    // That the new status stays on screen: orders-view.test.tsx.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

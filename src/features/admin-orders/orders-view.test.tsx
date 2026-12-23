// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { fetchOrdersPage } from "@/browser/admin-api";
import { adminKeys, AdminReadFailed, ORDERS_STALE_MS } from "@/core/admin-queries";
import type { AdminOrdersPage } from "@/core/admin-views";
import type { OrderStatus } from "@/core/db-types";
import { renderWithQueries } from "@/testing/admin-queries";
import { setOrderStatus } from "./actions";
import { OrdersView } from "./orders-view";

vi.mock("@/browser/admin-api", () => ({ fetchOrdersPage: vi.fn() }));
vi.mock("./actions", () => ({ setOrderStatus: vi.fn() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
const fetchMock = vi.mocked(fetchOrdersPage);

const page = (...statuses: OrderStatus[]): AdminOrdersPage => ({
  menus: [{ id: "m1", friday_date: "2099-01-02", status: "open" }],
  menuId: "m1",
  orders: statuses.map((status, i) => ({
    id: `o${i}`,
    number: i + 1,
    pickup_slot: "12:00–13:00",
    client_notes: "",
    status,
    total_agorot: 4500,
    client_name: `Client ${i + 1}`,
    clients: { phone: "+972500000001" },
    order_items: [],
  })),
});

beforeEach(() => {
  fetchMock.mockReset();
});

it("loads, and a failed load is an error with a retry, never an empty list (U-02)", async () => {
  fetchMock.mockRejectedValueOnce(new AdminReadFailed("read_failed"));
  fetchMock.mockResolvedValueOnce(page("new"));
  renderWithQueries(<OrdersView />);
  expect(screen.getByText("טוען…")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent("לא הצלחנו לטעון את הדף");
  await userEvent.setup().click(screen.getByRole("button", { name: "לנסות שוב" }));
  expect(await screen.findByText(/Client 1/)).toBeInTheDocument();
});

it("back on the page within a minute: the kept orders, and no request at all", () => {
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(adminKeys.orders(null), page("new"));
  rerender(<OrdersView />);
  expect(screen.getByText(/Client 1/)).toBeInTheDocument();
  expect(client.isFetching()).toBe(0);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("back on the page later: the kept orders at once, then the new ones", async () => {
  let arrive!: (page: AdminOrdersPage) => void;
  fetchMock.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(adminKeys.orders(null), page("new"), {
    updatedAt: Date.now() - ORDERS_STALE_MS,
  });
  rerender(<OrdersView />);
  expect(screen.getByText(/Client 1/)).toBeInTheDocument();
  expect(screen.queryByText("טוען…")).not.toBeInTheDocument();
  arrive(page("new", "new"));
  expect(await screen.findByText(/Client 2/)).toBeInTheDocument();
});

it("when the refresh fails, keeps the orders and says they may be old", async () => {
  fetchMock.mockRejectedValue(new AdminReadFailed("read_failed"));
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(adminKeys.orders(null), page("new"), {
    updatedAt: Date.now() - ORDERS_STALE_MS,
  });
  rerender(<OrdersView />);
  expect(await screen.findByRole("alert")).toHaveTextContent("אולי לא מעודכן");
  expect(screen.getByText(/Client 1/)).toBeInTheDocument();
});

it("a status change shows at once and stays once the refreshed order has it", async () => {
  fetchMock.mockResolvedValueOnce(page("new")).mockResolvedValue(page("paid"));
  vi.mocked(setOrderStatus).mockResolvedValue({ ok: true, data: null });
  renderWithQueries(<OrdersView />);
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  await userEvent.setup().selectOptions(select, "paid");
  expect(select).toHaveValue("paid");
  await vi.waitFor(() => expect(select).toBeEnabled());
  expect(select).toHaveValue("paid");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("shows a status changed on another device after a refresh", async () => {
  fetchMock.mockResolvedValueOnce(page("new")).mockResolvedValue(page("picked_up"));
  const { client } = renderWithQueries(<OrdersView />);
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  await client.invalidateQueries({ queryKey: adminKeys.all });
  await vi.waitFor(() => expect(select).toHaveValue("picked_up"));
});

it("no menus kept and the refresh failed: says it may be old, not only 'no menus yet'", async () => {
  fetchMock.mockRejectedValue(new AdminReadFailed("read_failed"));
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(
    adminKeys.orders(null),
    { menus: [], menuId: null, orders: [] },
    { updatedAt: Date.now() - ORDERS_STALE_MS },
  );
  rerender(<OrdersView />);
  expect(await screen.findByRole("alert")).toHaveTextContent("אולי לא מעודכן");
  expect(screen.getByRole("link", { name: "ליצירת תפריט ראשון" })).toBeInTheDocument();
});

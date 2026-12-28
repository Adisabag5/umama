// @vitest-environment jsdom
import { onlineManager } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchOrdersPage } from "@/browser/admin-api";
import { adminKeys, AdminReadFailed, ORDERS_STALE_MS } from "@/core/admin-queries";
import type { AdminOrdersPage as OrdersData } from "@/core/admin-views";
import type { OrderStatus } from "@/core/db-types";
import { renderWithQueries } from "@/testing/admin-queries";
import { setOrderStatus } from "./actions";
import { AdminOrdersPage } from "./admin-orders-page";

vi.mock("@/browser/admin-api", () => ({ fetchOrdersPage: vi.fn() }));
vi.mock("./actions", () => ({ setOrderStatus: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useSearchParams: () => new URLSearchParams(address.search),
}));
// The query part of the page's address.
const address = vi.hoisted(() => ({ search: "" }));
const fetchMock = vi.mocked(fetchOrdersPage);

const page = (...statuses: OrderStatus[]): OrdersData => ({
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
  address.search = "";
});
afterEach(() => onlineManager.setOnline(true));

it("loads, and a failed load is an error with a retry, never an empty list (U-02)", async () => {
  fetchMock.mockRejectedValueOnce(new AdminReadFailed("read_failed"));
  fetchMock.mockResolvedValueOnce(page("new"));
  renderWithQueries(<AdminOrdersPage />);
  expect(screen.getByText("טוען…")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent("לא הצלחנו לטעון את הדף");
  await userEvent.setup().click(screen.getByRole("button", { name: "לנסות שוב" }));
  expect(await screen.findByText(/Client 1/)).toBeInTheDocument();
});

it("back on the page within a minute: the kept orders, and no request at all", () => {
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(adminKeys.orders(null), page("new"));
  rerender(<AdminOrdersPage />);
  expect(screen.getByText(/Client 1/)).toBeInTheDocument();
  expect(client.isFetching()).toBe(0);
  expect(fetchMock).not.toHaveBeenCalled();
});

// The key is the one the server's first load uses for the same address.
const PICKED = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
it.each([
  ["an empty ?menu=", "menu=", null],
  ["a ?menu= that is no id", "menu=invalid", null],
  ["a picked Friday", `menu=${PICKED}`, PICKED],
])("%s: shows what the server loaded, and no request at all", (_name, search, loaded) => {
  address.search = search;
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(adminKeys.orders(loaded), page("new"));
  rerender(<AdminOrdersPage />);
  expect(screen.getByText(/Client 1/)).toBeInTheDocument();
  expect(client.isFetching()).toBe(0);
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  ["a ?menu= that is no id", "menu=invalid", null],
  ["a picked Friday", `menu=${PICKED}`, PICKED],
])("%s, nothing loaded yet: asks for the Friday it is kept under", async (_name, search, asked) => {
  address.search = search;
  fetchMock.mockResolvedValue(page("new"));
  const { client } = renderWithQueries(<AdminOrdersPage />);
  expect(await screen.findByText(/Client 1/)).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(asked, expect.anything());
  expect(client.getQueryData(adminKeys.orders(asked))).toEqual(page("new"));
});

it("shows new orders by itself, without leaving the page", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    fetchMock.mockResolvedValueOnce(page("new")).mockResolvedValue(page("new", "new"));
    renderWithQueries(<AdminOrdersPage />);
    expect(await screen.findByText(/Client 1/)).toBeInTheDocument();
    expect(screen.queryByText(/Client 2/)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(ORDERS_STALE_MS));
    expect(await screen.findByText(/Client 2/)).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});

it("back on the page later: the kept orders at once, then the new ones", async () => {
  let arrive!: (page: OrdersData) => void;
  fetchMock.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
  const { client, rerender } = renderWithQueries(<p>another page</p>);
  client.setQueryData(adminKeys.orders(null), page("new"), {
    updatedAt: Date.now() - ORDERS_STALE_MS,
  });
  rerender(<AdminOrdersPage />);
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
  rerender(<AdminOrdersPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("אולי לא מעודכן");
  expect(screen.getByText(/Client 1/)).toBeInTheDocument();
});

it("a status change shows at once and stays once the refreshed order has it", async () => {
  fetchMock.mockResolvedValueOnce(page("new")).mockResolvedValue(page("paid"));
  vi.mocked(setOrderStatus).mockResolvedValue({ ok: true, data: null });
  renderWithQueries(<AdminOrdersPage />);
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  await userEvent.setup().selectOptions(select, "paid");
  expect(select).toHaveValue("paid");
  await vi.waitFor(() => expect(select).toBeEnabled());
  expect(select).toHaveValue("paid");
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("shows a status changed on another device after a refresh", async () => {
  fetchMock.mockResolvedValueOnce(page("new")).mockResolvedValue(page("picked_up"));
  const { client } = renderWithQueries(<AdminOrdersPage />);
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
  rerender(<AdminOrdersPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("אולי לא מעודכן");
  expect(screen.getByRole("link", { name: "ליצירת תפריט ראשון" })).toBeInTheDocument();
});

// The database has the new status, so the page never goes back to the old one,
// nor counts the order's money and dishes as before.
it.each([
  ["the refresh failed", () => fetchMock.mockRejectedValue(new AdminReadFailed("read_failed"))],
  ["the connection dropped", () => onlineManager.setOnline(false)],
])("a saved status stays, also in the totals and what to cook, when %s", async (_name, breakIt) => {
  const [order] = page("new").orders;
  const orders = [
    { ...order!, order_items: [{ dish_id: "d", dish_name_he: "אורז", quantity: 3 }] },
  ];
  fetchMock.mockResolvedValueOnce({ ...page(), orders });
  vi.mocked(setOrderStatus).mockImplementation(() => {
    breakIt();
    return Promise.resolve({ ok: true, data: null });
  });
  const { client } = renderWithQueries(<AdminOrdersPage />);
  // The same order, kept under the picked Friday's address too.
  client.setQueryData(adminKeys.orders("m1"), { ...page(), orders });
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  expect(screen.getByText("מה לבשל")).toBeInTheDocument();
  await userEvent.setup().selectOptions(select, "cancelled");
  await vi.waitFor(() => expect(select).toBeEnabled());
  expect(select).toHaveValue("cancelled");
  expect(screen.queryByText("מה לבשל")).not.toBeInTheDocument();
  expect(client.getQueryData<OrdersData>(adminKeys.orders("m1"))?.orders[0]?.status).toBe(
    "cancelled",
  );
});

it("a refused status goes back to the saved one", async () => {
  fetchMock.mockResolvedValue(page("cancelled"));
  vi.mocked(setOrderStatus).mockResolvedValue({ ok: false, error: { code: "sold_out" } });
  renderWithQueries(<AdminOrdersPage />);
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  await userEvent.setup().selectOptions(select, "new");
  await vi.waitFor(() => expect(select).toHaveAttribute("aria-invalid", "true"));
  expect(select).toHaveValue("cancelled");
});

it("a saved status doesn't wait for the refresh, which then brings the rest", async () => {
  let arrive!: (page: OrdersData) => void;
  fetchMock
    .mockResolvedValueOnce(page("new"))
    .mockReturnValue(new Promise((resolve) => (arrive = resolve)));
  vi.mocked(setOrderStatus).mockResolvedValue({ ok: true, data: null });
  renderWithQueries(<AdminOrdersPage />);
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  await userEvent.setup().selectOptions(select, "paid");
  await vi.waitFor(() => expect(select).toBeEnabled());
  expect(select).toHaveValue("paid");
  arrive(page("paid", "new"));
  expect(await screen.findByText(/Client 2/)).toBeInTheDocument();
});

it("no answer to a status change that did save: the page reads it again", async () => {
  fetchMock.mockResolvedValueOnce(page("new")).mockResolvedValue(page("paid"));
  vi.mocked(setOrderStatus).mockRejectedValue(new TypeError("Failed to fetch"));
  renderWithQueries(<AdminOrdersPage />);
  const select = await screen.findByRole("combobox", { name: "סטטוס" });
  await userEvent.setup().selectOptions(select, "paid");
  expect(await screen.findByText(/לא קיבלנו תשובה/)).toBeInTheDocument();
  await vi.waitFor(() => expect(select).toHaveValue("paid"));
});

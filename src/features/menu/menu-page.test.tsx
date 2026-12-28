// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { saveCart } from "@/browser/saved-cart";
import type { MenuDish } from "@/core/menu";
import en from "@/i18n/dictionaries/en.json";
import { placeOrder } from "./actions";
import { MenuPage } from "./menu-page";

// The order form is tested on its own (components/order-sheet/order-sheet.test.tsx).
vi.mock("./actions", () => ({ placeOrder: vi.fn() }));

// jsdom has no scrolling.
const scrollTo = vi.fn();
beforeAll(() => {
  Element.prototype.scrollTo = scrollTo;
});

beforeEach(() => saveCart("menu", {}));

const dish = (id: string, change: Partial<MenuDish> = {}): MenuDish => ({
  id,
  category: "mains",
  name: id,
  note: "",
  description: `About ${id}`,
  priceAgorot: 4500,
  photo: null,
  portionsLeft: null,
  ...change,
});

const menuOf = (dishes: MenuDish[], ordersOpen = true, menuId = "menu") => (
  <MenuPage
    lang="en"
    menuId={menuId}
    pickupSlots={["12:00–13:00"]}
    categories={[
      { id: "mains", label: "Main dishes" },
      { id: "sides", label: "On the side" },
    ]}
    dishes={dishes}
    labels={{
      groups: en.home.menuTitle,
      add: en.home.add,
      about: en.home.about,
      orderBar: en.home.orderBar,
    }}
    t={en.order}
    ordersOpen={ordersOpen}
  />
);

const renderMenu = (dishes: MenuDish[], ordersOpen = true) => render(menuOf(dishes, ordersOpen));

const card = (name: string) => screen.getByRole("heading", { name }).closest("li")!;

describe("MenuPage", () => {
  it("shows the first group, and another group when its tab is chosen", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken"), dish("Rice", { category: "sides" })]);
    expect(screen.getByRole("tab", { name: "Main dishes" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByRole("heading", { name: "Rice" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "On the side" }));
    expect(screen.getByRole("heading", { name: "Rice" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Chicken" })).not.toBeInTheDocument();
  });

  it("adds dishes to the order and shows the count and total", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken"), dish("Beef", { priceAgorot: 6000 })]);
    expect(screen.queryByRole("button", { name: /Your order/ })).not.toBeInTheDocument();

    await user.click(within(card("Chicken")).getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "Add one more: Chicken" }));
    await user.click(within(card("Beef")).getByRole("button", { name: "Add" }));

    expect(screen.getByRole("button", { name: /Your order/ })).toHaveTextContent(
      "Your order (3)₪150",
    );
  });

  it("removes a dish when its count goes back to zero", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "Remove one: Chicken" }));
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Your order/ })).not.toBeInTheDocument();
  });

  it("stops at the portions left", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken", { portionsLeft: 2 })]);
    expect(screen.getByText("2 left")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add" }));
    const more = screen.getByRole("button", { name: "Add one more: Chicken" });
    await user.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByRole("button", { name: /Your order/ })).toHaveTextContent(
      "Your order (2)₪90",
    );
  });

  it("marks a sold-out dish and offers no button", () => {
    renderMenu([dish("Chicken", { portionsLeft: 0 })]);
    expect(within(card("Chicken")).getByText("Sold out")).toBeInTheDocument();
    expect(within(card("Chicken")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the menu without add buttons after the deadline", () => {
    renderMenu([dish("Chicken")], false);
    expect(screen.getByRole("heading", { name: "Chicken" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add" })).not.toBeInTheDocument();
  });

  it("opens the order form from the order bar", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: /Your order/ }));
    expect(screen.getByRole("heading", { name: "Your order" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send order · ₪45" })).toBeInTheDocument();
  });

  it("empties the cart once the order is placed, and shows the confirmation (U-12)", async () => {
    vi.mocked(placeOrder).mockResolvedValueOnce({
      ok: true,
      data: { number: 9, totalAgorot: 4500, changed: false, whatsappUrl: null },
    });
    const user = userEvent.setup();
    renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: /Your order/ }));
    await user.type(screen.getByLabelText("Name"), "Dana");
    await user.type(screen.getByLabelText("Mobile phone"), "050-123-4567");
    await user.click(screen.getByRole("button", { name: /Send order/ }));

    expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en.order.back }));
    expect(screen.queryByRole("button", { name: /Your order/ })).not.toBeInTheDocument();
  });

  it("a retry is the same order, even after going back or reloading; the next is new", async () => {
    const user = userEvent.setup();
    const sentId = () => vi.mocked(placeOrder).mock.lastCall?.[1].get("requestId");
    const order = async () => {
      await user.click(screen.getByRole("button", { name: /Your order/ }));
      await user.type(screen.getByLabelText("Name"), "Dana");
      await user.type(screen.getByLabelText("Mobile phone"), "050-123-4567");
      await user.click(screen.getByRole("button", { name: /Send order/ }));
    };
    vi.mocked(placeOrder).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const page = renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await order();
    await screen.findByRole("alert");
    const first = sentId();
    page.unmount(); // the page is reloaded: the cart and the order's id are kept

    vi.mocked(placeOrder).mockResolvedValue({
      ok: true,
      data: { number: 9, totalAgorot: 4500, changed: false, whatsappUrl: null },
    });
    renderMenu([dish("Chicken")]);
    await order();
    await screen.findByText(en.order.successTitle);
    expect(sentId()).toBe(first);

    await user.click(screen.getByRole("button", { name: en.order.back }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await order();
    await screen.findByText(en.order.successTitle);
    expect(sentId()).not.toBe(first);
  });

  it("keeps the cart when the page is opened again, for the same menu only", async () => {
    const user = userEvent.setup();
    const page = renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    page.unmount();

    const again = renderMenu([dish("Chicken")]);
    expect(screen.getByRole("button", { name: /Your order/ })).toHaveTextContent("Your order (1)");
    again.unmount();

    render(menuOf([dish("Chicken")], true, "next week"));
    expect(screen.queryByRole("button", { name: /Your order/ })).not.toBeInTheDocument();
  });

  it("after a refusal, the form shows what can still be ordered and keeps what was typed", async () => {
    const user = userEvent.setup();
    const beef = dish("Beef", { priceAgorot: 6000 });
    const { rerender } = renderMenu([dish("Chicken"), beef]);
    for (const add of screen.getAllByRole("button", { name: "Add" })) await user.click(add);
    await user.click(screen.getByRole("button", { name: /Your order/ }));
    await user.type(screen.getByLabelText("Name"), "Dana");
    await user.type(screen.getByLabelText("Mobile phone"), "050-123-4567");
    vi.mocked(placeOrder).mockResolvedValueOnce({ ok: false, error: { code: "sold_out" } });
    await user.click(screen.getByRole("button", { name: "Send order · ₪105" }));
    // The answer brings the menu as it is now.
    rerender(menuOf([dish("Chicken", { portionsLeft: 0 }), { ...beef, priceAgorot: 7000 }]));

    expect(await screen.findByRole("alert")).toHaveTextContent(en.order.errors.sold_out);
    expect(screen.queryByText("1 × Chicken")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Dana");

    vi.mocked(placeOrder).mockResolvedValueOnce({
      ok: true,
      data: { number: 9, totalAgorot: 7000, changed: false, whatsappUrl: null },
    });
    await user.click(screen.getByRole("button", { name: "Send order · ₪70" }));
    expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
    expect(vi.mocked(placeOrder).mock.lastCall?.[1].getAll("dish")).toEqual(["Beef"]);
    await user.click(screen.getByRole("button", { name: en.order.back }));
    expect(screen.queryByRole("button", { name: /Your order/ })).not.toBeInTheDocument();
  });

  it("scrolls the dishes to the top when a tab is tapped, also the open one", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken"), dish("Rice", { category: "sides" })]);

    await user.click(screen.getByRole("tab", { name: "Main dishes" }));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("tab", { name: "On the side" }));
    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0 });
    expect(scrollTo.mock.contexts.at(-1)).toBe(screen.getByRole("tabpanel"));
  });

  it("stops at 20 portions of a dish without a limit", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    const more = screen.getByRole("button", { name: "Add one more: Chicken" });
    for (let i = 0; i < 18; i++) await user.click(more);
    expect(more).toBeEnabled();
    await user.click(more);
    expect(more).toBeDisabled();
    expect(screen.getByRole("button", { name: /Your order/ })).toHaveTextContent("Your order (20)");
  });

  it("says how many portions are left only when they are few", () => {
    renderMenu([dish("Chicken", { portionsLeft: 5 }), dish("Beef", { portionsLeft: 6 })]);
    expect(screen.getByText("5 left")).toBeInTheDocument();
    expect(screen.queryByText("6 left")).not.toBeInTheDocument();
  });

  it("loads only the group's first photo right away", () => {
    renderMenu([dish("Chicken", { photo: "/a.jpg" }), dish("Beef", { photo: "/b.jpg" })]);
    expect(screen.getByRole("img", { name: "Chicken" })).toHaveAttribute("loading", "eager");
    expect(screen.getByRole("img", { name: "Beef" })).toHaveAttribute("loading", "lazy");
  });

  it("offers no way to order once orders close, even with dishes in the cart", async () => {
    const user = userEvent.setup();
    const dishes = [dish("Chicken")];
    const { rerender } = renderMenu(dishes);
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("button", { name: /Your order/ })).toBeInTheDocument();
    rerender(menuOf(dishes, false));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("closing the order form forgets what was typed and keeps the cart", async () => {
    const user = userEvent.setup();
    renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: /Your order/ }));
    await user.type(screen.getByLabelText("Name"), "Dana");
    await user.click(screen.getByRole("button", { name: en.order.back }));
    await user.click(screen.getByRole("button", { name: /Your order/ }));
    expect(screen.getByLabelText("Name")).toHaveValue("");
  });

  it("keeps a cart that changed while the order was being sent", async () => {
    let answer!: (r: Awaited<ReturnType<typeof placeOrder>>) => void;
    vi.mocked(placeOrder).mockImplementationOnce(
      () => new Promise((resolve) => (answer = resolve)),
    );
    const user = userEvent.setup();
    renderMenu([dish("Chicken")]);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: /Your order/ }));
    await user.type(screen.getByLabelText("Name"), "Dana");
    await user.type(screen.getByLabelText("Mobile phone"), "050-123-4567");
    await user.click(screen.getByRole("button", { name: /Send order/ }));

    // The menu behind the form can still be reached by keyboard.
    await user.click(screen.getByRole("button", { name: "Add one more: Chicken" }));
    answer({
      ok: true,
      data: { number: 9, totalAgorot: 4500, changed: false, whatsappUrl: null },
    });
    expect(await screen.findByText(en.order.successTitle)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: en.order.back }));
    expect(screen.getByRole("button", { name: /Your order/ })).toHaveTextContent("Your order (2)");
  });
});

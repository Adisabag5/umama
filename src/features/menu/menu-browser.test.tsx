// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { placeOrder } from "./actions";
import { MenuBrowser, type MenuDish } from "./menu-browser";

// The order form is tested on its own (order-sheet.test.tsx).
vi.mock("./actions", () => ({ placeOrder: vi.fn() }));

// jsdom has no scrolling.
beforeAll(() => {
  Element.prototype.scrollTo = vi.fn();
});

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

function renderMenu(dishes: MenuDish[], ordersOpen = true) {
  return render(
    <MenuBrowser
      lang="en"
      menuId="menu"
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
    />,
  );
}

const card = (name: string) => screen.getByRole("heading", { name }).closest("li")!;

describe("MenuBrowser", () => {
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
      await user.click(screen.getByRole("button", { name: "Add" }));
      await user.click(screen.getByRole("button", { name: /Your order/ }));
      await user.type(screen.getByLabelText("Name"), "Dana");
      await user.type(screen.getByLabelText("Mobile phone"), "050-123-4567");
      await user.click(screen.getByRole("button", { name: /Send order/ }));
    };
    vi.mocked(placeOrder).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const page = renderMenu([dish("Chicken")]);
    await order();
    await screen.findByRole("alert");
    const first = sentId();
    page.unmount(); // the page is reloaded: the cart is gone, the order's id is not

    vi.mocked(placeOrder).mockResolvedValue({
      ok: true,
      data: { number: 9, totalAgorot: 4500, changed: false, whatsappUrl: null },
    });
    renderMenu([dish("Chicken")]);
    await order();
    await screen.findByText(en.order.successTitle);
    expect(sentId()).toBe(first);

    await user.click(screen.getByRole("button", { name: en.order.back }));
    await order();
    await screen.findByText(en.order.successTitle);
    expect(sentId()).not.toBe(first);
  });
});

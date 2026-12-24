// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { menuErrorText } from "@/i18n/admin-he";
import { renderWithQueries } from "@/testing/admin-queries";
import { describe, expect, it, vi } from "vitest";
import { adminKeys } from "@/core/admin-queries";
import type { AdminEditorMenu } from "@/core/admin-views";
import type { EditorDish } from "@/core/menu-editor";
import { deleteMenu, saveMenu } from "@/features/admin-menu-editor/actions";
import { MenuForm } from "./menu-form";

vi.mock("@/features/admin-menu-editor/actions", () => ({ saveMenu: vi.fn(), deleteMenu: vi.fn() }));
const saveMenuMock = vi.mocked(saveMenu);

const menu: AdminEditorMenu = {
  id: "m",
  friday_date: "2099-01-02",
  order_deadline: "2099-01-01T20:00:00Z", // 22:00 in Israel
  pickup_slots: ["12:00–13:00"],
  status: "draft",
};
const dish = (id: string, name: string): EditorDish => ({
  id,
  group: "עיקריות",
  groupOrder: 0,
  name,
  hidden: false,
  regularPrice: 4500,
  checked: true,
  order: 0,
  price: "",
  limit: "10",
});

describe("MenuForm field errors (U-08)", () => {
  it("shows a dish's bad limit next to that dish only, and keeps every typed value", async () => {
    saveMenuMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "bad_limit",
        fieldErrors: { limit_b: ["bad_limit"] },
      },
    });
    const user = userEvent.setup();
    renderWithQueries(
      <MenuForm menu={menu} dishes={[dish("a", "עוף"), dish("b", "אורז")]} canDelete={false} />,
    );
    const rows = screen.getAllByRole("listitem");
    const limitB = within(rows[1]!).getByLabelText("מקסימום");
    const limitA = within(rows[0]!).getByLabelText("מקסימום");
    const deadline = screen.getByLabelText("ההזמנות נסגרות ב-");
    await user.clear(limitA);
    await user.type(limitA, "7");
    await user.clear(limitB);
    await user.type(limitB, "-3");
    fireEvent.change(deadline, { target: { value: "2099-01-01T21:00" } });
    await user.click(screen.getByRole("radio", { name: "פתוח להזמנות" }));
    await user.click(screen.getByRole("button", { name: "שמירה" }));

    await waitFor(() => expect(limitB).toHaveAttribute("aria-invalid", "true"));
    expect(limitB).toHaveAccessibleDescription("מגבלת מנות לא תקינה באחת המנות.");
    await waitFor(() => expect(limitB).toHaveFocus());
    expect(limitB).toHaveValue("-3");
    expect(limitA).not.toHaveAttribute("aria-invalid");
    expect(limitA).toHaveValue("7");
    expect(screen.getByLabelText("ההזמנות נסגרות ב-")).toHaveValue("2099-01-01T21:00");
    expect(screen.getByRole("radio", { name: "פתוח להזמנות" })).toBeChecked();
  });
});

describe("after a save, the other admin pages show it", () => {
  it.each([
    ["saved", { ok: true, data: null }, true],
    [
      "the menu saved but its dishes didn't",
      { ok: false, error: { code: "items_not_saved" } },
      true,
    ],
    ["nothing saved", { ok: false, error: { code: "save_failed" } }, false],
  ] as const)("%s", async (_name, result, refreshed) => {
    saveMenuMock.mockResolvedValueOnce(result);
    const { client } = renderWithQueries(
      <MenuForm menu={menu} dishes={[dish("a", "עוף")]} canDelete={false} />,
    );
    client.setQueryData(adminKeys.menus, {});
    await userEvent.setup().click(screen.getByRole("button", { name: "שמירה" }));
    // The form's answer: "saved", or what went wrong.
    await screen.findByText(result.ok ? "נשמר ✓" : menuErrorText[result.error.code]);
    expect(client.getQueryState(adminKeys.menus)?.isInvalidated).toBe(refreshed);
  });
});

// It used to come back ticked, and the next save put it on the menu again.
it("a dish taken off the menu stays off after a refused save", async () => {
  saveMenuMock.mockResolvedValueOnce({ ok: false, error: { code: "save_failed" } });
  const user = userEvent.setup();
  renderWithQueries(
    <MenuForm menu={menu} dishes={[dish("a", "עוף"), dish("b", "אורז")]} canDelete={false} />,
  );
  await user.click(screen.getByRole("checkbox", { name: "עוף" }));
  await user.click(screen.getByRole("button", { name: "שמירה" }));
  await screen.findByRole("alert");
  expect(screen.getByRole("checkbox", { name: "עוף" })).not.toBeChecked();
  expect(screen.getByRole("heading", { name: "מנות בתפריט (1)" })).toBeInTheDocument();

  saveMenuMock.mockResolvedValueOnce({ ok: true, data: null });
  await user.click(screen.getByRole("button", { name: "שמירה" }));
  await screen.findByText("נשמר ✓");
  expect(saveMenuMock.mock.lastCall?.[1].getAll("dish")).toEqual(["b"]);
});

it("no answer to a delete: the menu stays open and says nobody knows", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.mocked(deleteMenu).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  renderWithQueries(<MenuForm menu={menu} dishes={[dish("a", "עוף")]} canDelete />);
  await userEvent.setup().click(screen.getByRole("button", { name: "מחיקת התפריט" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("לא קיבלנו תשובה");
  expect(screen.getByRole("checkbox", { name: "עוף" })).toBeChecked();
  expect(screen.getByRole("button", { name: "מחיקת התפריט" })).toBeEnabled();
});

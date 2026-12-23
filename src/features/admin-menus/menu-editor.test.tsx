// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { menuErrorText } from "@/i18n/admin-he";
import { renderWithQueries } from "@/testing/admin-queries";
import { describe, expect, it, vi } from "vitest";
import { adminKeys } from "@/core/admin-queries";
import type { EditorDish } from "@/core/menu-editor";
import { saveMenu } from "./actions";
import { MenuEditor } from "./menu-editor";

vi.mock("./actions", () => ({ saveMenu: vi.fn(), deleteMenu: vi.fn() }));
const saveMenuMock = vi.mocked(saveMenu);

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

describe("MenuEditor field errors (U-08)", () => {
  it("shows a dish's bad limit next to that dish only, and keeps every typed value", async () => {
    saveMenuMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "bad_limit",
        fieldErrors: { limit_b: ["bad_limit"] },
        values: {
          status: "open",
          order_deadline: "2099-01-01T21:00",
          pickup_slots: "9:00",
          dish: ["a", "b"],
          limit_a: "7",
          limit_b: "-3",
        },
      },
    });
    const user = userEvent.setup();
    renderWithQueries(
      <MenuEditor
        menuId="m"
        deadline="2099-01-01T22:00"
        slots="12:00–13:00"
        status="draft"
        dishes={[dish("a", "עוף"), dish("b", "אורז")]}
        canDelete={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "שמירה" }));

    const rows = screen.getAllByRole("listitem");
    const limitB = within(rows[1]!).getByLabelText("מקסימום");
    const limitA = within(rows[0]!).getByLabelText("מקסימום");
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
      <MenuEditor
        menuId="m"
        deadline="2099-01-01T22:00"
        slots="12:00–13:00"
        status="draft"
        dishes={[dish("a", "עוף")]}
        canDelete={false}
      />,
    );
    client.setQueryData(adminKeys.menus, {});
    await userEvent.setup().click(screen.getByRole("button", { name: "שמירה" }));
    // The form's answer: "saved", or what went wrong.
    await screen.findByText(result.ok ? "נשמר ✓" : menuErrorText[result.error.code]);
    expect(client.getQueryState(adminKeys.menus)?.isInvalidated).toBe(refreshed);
  });
});

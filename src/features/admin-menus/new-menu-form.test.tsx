// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQueries } from "@/testing/admin-queries";
import { expect, it, vi } from "vitest";
import { createMenu } from "./actions";
import { NewMenuForm } from "./new-menu-form";

vi.mock("./actions", () => ({ createMenu: vi.fn() }));

it("shows 'already has a menu' next to the date and keeps the date (U-08)", async () => {
  vi.mocked(createMenu).mockResolvedValueOnce({
    ok: false,
    error: {
      code: "menu_exists",
      fieldErrors: { friday_date: ["menu_exists"] },
      values: { friday_date: "2099-01-09" },
    },
  });
  const user = userEvent.setup();
  renderWithQueries(<NewMenuForm suggested="2099-01-02" />);
  await user.click(screen.getByRole("button", { name: "יצירה" }));
  const date = await screen.findByLabelText("לשישי");
  await waitFor(() => expect(date).toHaveAccessibleDescription("כבר יש תפריט לשישי הזה."));
  expect(date).toHaveValue("2099-01-09");
  expect(screen.getByRole("checkbox")).not.toBeChecked();
});

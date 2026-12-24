// @vitest-environment jsdom
import { Activity } from "react";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQueries } from "@/testing/admin-queries";
import { describe, expect, it, vi } from "vitest";
import { createMenu } from "@/features/admin-menu-list/actions";
import { NewMenuForm } from "./new-menu-form";

vi.mock("@/features/admin-menu-list/actions", () => ({ createMenu: vi.fn() }));

it("shows 'already has a menu' next to the date and keeps the date (U-08)", async () => {
  vi.mocked(createMenu).mockResolvedValueOnce({
    ok: false,
    error: {
      code: "menu_exists",
      fieldErrors: { friday_date: ["menu_exists"] },
    },
  });
  const user = userEvent.setup();
  renderWithQueries(<NewMenuForm suggested="2099-01-02" />);
  await user.clear(screen.getByLabelText("לשישי"));
  await user.type(screen.getByLabelText("לשישי"), "2099-01-09");
  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "יצירה" }));
  const date = await screen.findByLabelText("לשישי");
  await waitFor(() => expect(date).toHaveAccessibleDescription("כבר יש תפריט לשישי הזה."));
  expect(date).toHaveValue("2099-01-09");
  expect(screen.getByRole("checkbox")).not.toBeChecked();
});

// Next keeps the page it left, hidden, and shows it again on return.
describe("after a menu was created, on return it is a new form", () => {
  const redirectError = Object.assign(new Error("NEXT_REDIRECT"), {
    digest: "NEXT_REDIRECT;push;/admin/menus/m;303;",
  });
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <NewMenuForm suggested="2099-01-02" />
    </Activity>
  );
  async function create() {
    let redirect!: () => void;
    vi.mocked(createMenu).mockReturnValueOnce(
      new Promise((_, reject) => (redirect = () => reject(redirectError))),
    );
    const user = userEvent.setup();
    const { rerender } = renderWithQueries(page("visible"));
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "יצירה" }));
    expect(await screen.findByRole("button", { name: "רגע…" })).toBeDisabled();
    return { redirect, rerender };
  }
  async function expectNewForm() {
    expect(await screen.findByRole("button", { name: "יצירה" })).toBeEnabled();
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  }

  it("when the redirect came well before the editor opened", async () => {
    const { redirect, rerender } = await create();
    redirect();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByRole("button", { name: "רגע…" })).toBeDisabled();
    rerender(page("hidden"));
    rerender(page("visible"));
    await expectNewForm();
  });

  it("when both came at the same moment", async () => {
    const { redirect, rerender } = await create();
    redirect();
    await act(() => Promise.resolve());
    rerender(page("hidden"));
    rerender(page("visible"));
    await expectNewForm();
  });

  it("when the editor opened first", async () => {
    const { redirect, rerender } = await create();
    rerender(page("hidden"));
    redirect();
    await act(() => Promise.resolve());
    rerender(page("visible"));
    await expectNewForm();
  });

  it("when the page was left and opened again before the answer", async () => {
    const { redirect, rerender } = await create();
    rerender(page("hidden"));
    rerender(page("visible"));
    redirect();
    await expectNewForm();
  });
});

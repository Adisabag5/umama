// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { renderWithQueries } from "@/testing/admin-queries";
import { signOut } from "@/features/admin-panel/actions";
import { SignOutButton } from "./sign-out-button";

vi.mock("@/features/admin-panel/actions", () => ({ signOut: vi.fn(() => Promise.resolve()) }));

it("ends the session first, then loads the sign-in page from scratch", async () => {
  const leaveTo = vi.fn(() => expect(signOut).toHaveBeenCalledOnce());
  renderWithQueries(<SignOutButton leaveTo={leaveTo} />);
  await userEvent.setup().click(screen.getByRole("button", { name: "יציאה" }));
  await waitFor(() => expect(leaveTo).toHaveBeenCalledExactlyOnceWith("/admin/login"));
});

it("couldn't sign out: stays, and says so", async () => {
  vi.mocked(signOut).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const leaveTo = vi.fn();
  renderWithQueries(<SignOutButton leaveTo={leaveTo} />);
  await userEvent.setup().click(screen.getByRole("button", { name: "יציאה" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("לא הצלחנו לצאת");
  expect(leaveTo).not.toHaveBeenCalled();
});

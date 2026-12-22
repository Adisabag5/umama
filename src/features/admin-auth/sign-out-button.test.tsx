// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { signOut } from "./actions";
import { SignOutButton } from "./sign-out-button";

vi.mock("./actions", () => ({ signOut: vi.fn(() => Promise.resolve()) }));

it("ends the session first, then loads the sign-in page from scratch", async () => {
  const leaveTo = vi.fn(() => expect(signOut).toHaveBeenCalledOnce());
  render(<SignOutButton leaveTo={leaveTo} />);
  await userEvent.setup().click(screen.getByRole("button", { name: "יציאה" }));
  await waitFor(() => expect(leaveTo).toHaveBeenCalledExactlyOnceWith("/admin/login"));
});

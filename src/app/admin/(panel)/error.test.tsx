// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import AdminError from "./error";

it("shows a calm error with a retry, never the error itself (U-02)", async () => {
  const retry = vi.fn();
  render(<AdminError error={new Error("getMenuForEditor failed")} retry={retry} />);
  expect(screen.getByRole("alert")).toHaveTextContent("לא הצלחנו לטעון את הדף");
  expect(screen.queryByText(/getMenuForEditor/)).not.toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: "לנסות שוב" }));
  expect(retry).toHaveBeenCalledOnce();
});

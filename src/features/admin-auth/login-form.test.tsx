// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { signIn } from "./actions";
import { LoginForm } from "./login-form";

vi.mock("./actions", () => ({ signIn: vi.fn() }));

it("keeps the email but never the password after a failed sign-in (U-08)", async () => {
  vi.mocked(signIn).mockResolvedValueOnce({ ok: false, error: { code: "wrong_credentials" } });
  const user = userEvent.setup();
  render(<LoginForm notAdmin={false} />);
  await user.type(screen.getByLabelText("אימייל"), "adi@example.com");
  await user.type(screen.getByLabelText("סיסמה"), "secret-pass");
  await user.click(screen.getByRole("button", { name: "כניסה" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("האימייל או הסיסמה לא נכונים.");
  expect(screen.getByLabelText("אימייל")).toHaveValue("adi@example.com");
  expect(screen.getByLabelText("סיסמה")).toHaveValue("");
  expect(screen.getByLabelText("סיסמה")).toHaveFocus();
  expect(screen.getByLabelText("סיסמה")).toHaveAccessibleDescription(
    "האימייל או הסיסמה לא נכונים.",
  );
});

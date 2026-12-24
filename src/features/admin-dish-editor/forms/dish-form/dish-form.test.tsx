// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithQueries } from "@/testing/admin-queries";
import { actionRedirect } from "@/testing/next-mocks";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveDish } from "@/features/admin-dish-editor/actions";
import { PhotoStorageProvider } from "@/components/photo-storage";
import { DishForm } from "./dish-form";

vi.mock("@/features/admin-dish-editor/actions", () => ({ saveDish: vi.fn(), deleteDish: vi.fn() }));
vi.mock("@/browser/supabase/client", () => ({ browserSupabase: vi.fn() }));
const saveDishMock = vi.mocked(saveDish);

const config = { url: "https://test-project.supabase.invalid", publishableKey: "k" };

function renderForm() {
  return renderWithQueries(
    <PhotoStorageProvider config={config}>
      <DishForm dish={null} />
    </PhotoStorageProvider>,
  );
}

beforeEach(() => saveDishMock.mockReset());

describe("DishForm field errors (U-08)", () => {
  it("shows the error next to its field, keeps what was typed, focuses it; then saves once fixed", async () => {
    saveDishMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: "bad_price",
        fieldErrors: { price: ["bad_price"] },
      },
    });
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("שם בעברית"), "עוף בתנור");
    await user.type(screen.getByLabelText("Name in English"), "Oven chicken");
    await user.type(screen.getByLabelText("מחיר רגיל (₪)"), "free");
    await user.selectOptions(screen.getByLabelText("קבוצה"), "sides");
    await user.click(screen.getByRole("button", { name: "הוספת המנה" }));

    const price = await screen.findByLabelText("מחיר רגיל (₪)");
    await waitFor(() => expect(price).toHaveAttribute("aria-invalid", "true"));
    expect(price).toHaveAccessibleDescription("מחיר לא תקין.");
    await waitFor(() => expect(price).toHaveFocus());
    expect(price).toHaveValue("free");
    expect(screen.getByLabelText("שם בעברית")).toHaveValue("עוף בתנור");
    expect(screen.getByLabelText("שם בעברית")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("קבוצה")).toHaveValue("sides");
    expect(screen.getByRole("alert")).toHaveTextContent("יש שדות לתקן");

    saveDishMock.mockRejectedValueOnce(actionRedirect("/admin/dishes/d9?new=1"));
    await user.clear(price);
    await user.type(price, "45");
    await user.click(screen.getByRole("button", { name: "הוספת המנה" }));

    await waitFor(() => expect(saveDishMock).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText("מחיר רגיל (₪)")).not.toHaveAttribute("aria-invalid");
    const sent = saveDishMock.mock.calls[1]?.[1];
    expect(sent?.get("price")).toBe("45");
  });

  it("keeps a general error that belongs to no field", async () => {
    saveDishMock.mockResolvedValueOnce({ ok: false, error: { code: "save_failed" } });
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("שם בעברית"), "x");
    await user.type(screen.getByLabelText("Name in English"), "x");
    await user.type(screen.getByLabelText("מחיר רגיל (₪)"), "1");
    await user.click(screen.getByRole("button", { name: "הוספת המנה" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("לא נשמר. נסו שוב.");
  });

  it("puts a refused photo next to the photo", async () => {
    saveDishMock.mockResolvedValueOnce({
      ok: false,
      error: { code: "bad_photo", fieldErrors: { photo_url: ["bad_photo"] } },
    });
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("שם בעברית"), "x");
    await user.type(screen.getByLabelText("Name in English"), "x");
    await user.type(screen.getByLabelText("מחיר רגיל (₪)"), "1");
    await user.click(screen.getByRole("button", { name: "הוספת המנה" }));
    expect(await screen.findByLabelText("העלאת תמונה")).toHaveAccessibleDescription(
      "תמונה לא תקינה.",
    );
  });
});

it("no answer: keeps what was typed, says nobody knows if it was saved, and can be sent again", async () => {
  saveDishMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const user = userEvent.setup();
  renderForm();
  await user.type(screen.getByLabelText("שם בעברית"), "עוף");
  await user.type(screen.getByLabelText("Name in English"), "Chicken");
  await user.type(screen.getByLabelText("מחיר רגיל (₪)"), "45");
  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "הוספת המנה" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("לא קיבלנו תשובה");
  expect(screen.getByLabelText("שם בעברית")).toHaveValue("עוף");
  expect(screen.getByRole("checkbox")).not.toBeChecked();

  saveDishMock.mockRejectedValueOnce(actionRedirect("/admin/dishes/d9?new=1"));
  await user.click(screen.getByRole("button", { name: "הוספת המנה" }));
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(saveDishMock.mock.lastCall?.[1].get("name_he")).toBe("עוף");
});

// Adding a dish ends by opening its page, so anything typed meanwhile would be lost.
describe("while a new dish is being added", () => {
  async function add() {
    let answer!: { opens: () => void; fails: (error: Error) => void; refuses: () => void };
    saveDishMock.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        answer = {
          opens: () => reject(actionRedirect("/admin/dishes/d9?new=1")),
          fails: reject,
          refuses: () => resolve({ ok: false, error: { code: "save_failed" } }),
        };
      }),
    );
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("שם בעברית"), "עוף");
    await user.type(screen.getByLabelText("Name in English"), "Chicken");
    await user.type(screen.getByLabelText("מחיר רגיל (₪)"), "45");
    await user.click(screen.getByRole("button", { name: "הוספת המנה" }));
    expect(await screen.findByRole("button", { name: "שומר…" })).toBeDisabled();
    return { user, answer };
  }
  const fields = () => [
    ...screen.getAllByRole("textbox"),
    screen.getByRole("combobox"),
    screen.getByRole("checkbox"),
    screen.getByLabelText("העלאת תמונה"),
  ];

  it("nothing can be changed or sent again, and what was typed is sent", async () => {
    const { user, answer } = await add();
    for (const field of fields()) expect(field).toBeDisabled();
    fireEvent.submit(screen.getByRole("button", { name: "שומר…" }).closest("form")!);
    await user.type(screen.getByLabelText("שם בעברית"), " בתנור");
    expect(screen.getByLabelText("שם בעברית")).toHaveValue("עוף");
    expect(saveDishMock).toHaveBeenCalledTimes(1);
    expect(saveDishMock.mock.lastCall?.[1].get("name_he")).toBe("עוף");
    expect(saveDishMock.mock.lastCall?.[1].get("price")).toBe("45");

    answer.opens();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    for (const field of fields()) expect(field).toBeDisabled(); // until the dish's page opens
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each(["refuses", "fails"] as const)("when it %s, editing is back", async (how) => {
    const { user, answer } = await add();
    // A browser takes the focus away from what gets disabled; jsdom doesn't.
    act(() => (document.activeElement as HTMLElement).blur());
    answer[how](new TypeError("Failed to fetch"));
    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: "הוספת המנה" })).toHaveFocus();
    for (const field of fields()) expect(field).toBeEnabled();
    await user.type(screen.getByLabelText("שם בעברית"), " בתנור");
    expect(screen.getByLabelText("שם בעברית")).toHaveValue("עוף בתנור");
  });
});

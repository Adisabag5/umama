// @vitest-environment jsdom
import { Activity } from "react";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { fetchMenuForEditor } from "@/browser/admin-api";
import { AdminReadFailed } from "@/core/admin-queries";
import type { AdminMenuForEditor } from "@/core/admin-views";
import { menuErrorText } from "@/i18n/admin-he";
import { renderWithQueries } from "@/testing/admin-queries";
import { saveMenu } from "./actions";
import { AdminMenuEditorPage } from "./admin-menu-editor-page";

vi.mock("@/browser/admin-api", () => ({ fetchMenuForEditor: vi.fn() }));
vi.mock("./actions", () => ({ saveMenu: vi.fn(), deleteMenu: vi.fn() }));
vi.mock("next/navigation", async (actual) => ({
  ...(await actual<typeof import("next/navigation")>()),
  notFound: vi.fn(),
}));
const fetchMock = vi.mocked(fetchMenuForEditor);
const readFailed = new AdminReadFailed("read_failed");

const menu = (slot: string): AdminMenuForEditor => ({
  menu: {
    id: "m1",
    friday_date: "2099-01-02",
    order_deadline: "2099-01-01T20:00:00Z",
    pickup_slots: [slot],
    status: "draft",
  },
  items: [],
  dishes: [],
  orderCount: 0,
});
// By role: a hidden field can't be seen or used.
const slots = () => screen.queryByRole("textbox", { name: "שעות איסוף (שורה לכל אחת)" });

async function saveSlots(value: string) {
  const user = userEvent.setup();
  renderWithQueries(<AdminMenuEditorPage id="m1" copyFailed={false} />);
  const input = await screen.findByLabelText("שעות איסוף (שורה לכל אחת)");
  await user.clear(input);
  await user.type(input, value);
  await user.click(screen.getByRole("button", { name: "שמירה" }));
  return user;
}

beforeEach(() => {
  fetchMock.mockReset();
});

it("saved, but the reload failed: never the old values, says it was saved, and a retry loads it", async () => {
  vi.mocked(saveMenu).mockResolvedValue({ ok: true, data: null });
  fetchMock
    .mockResolvedValueOnce(menu("12:00"))
    .mockRejectedValueOnce(readFailed)
    .mockResolvedValue(menu("15:00"));
  const user = await saveSlots("15:00");
  expect(await screen.findByRole("alert")).toHaveTextContent("השינויים נשמרו");
  expect(slots()).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "לנסות שוב" }));
  await waitFor(() => expect(slots()).toHaveValue("15:00"));
});

it("only the menu row saved and the reload failed: keeps what was typed, and the error", async () => {
  vi.mocked(saveMenu).mockResolvedValue({
    ok: false,
    error: { code: "items_not_saved" },
  });
  fetchMock.mockResolvedValueOnce(menu("12:00")).mockRejectedValue(readFailed);
  await saveSlots("15:00");
  expect(await screen.findByText(menuErrorText.items_not_saved)).toBeInTheDocument();
  expect(slots()).toHaveValue("15:00");
});

it("typed while saving, and the reload failed: kept, and sent only after a retry loads", async () => {
  let answer!: () => void;
  vi.mocked(saveMenu)
    .mockReset()
    .mockReturnValueOnce(
      new Promise((resolve) => (answer = () => resolve({ ok: true, data: null }))),
    );
  fetchMock
    .mockResolvedValueOnce(menu("12:00"))
    .mockRejectedValueOnce(readFailed)
    .mockResolvedValue(menu("15:00"));
  const user = await saveSlots("15:00");
  await user.clear(slots()!);
  await user.type(slots()!, "16:00");
  answer();
  expect(await screen.findByRole("alert")).toHaveTextContent("השינויים נשמרו");
  expect(screen.queryByRole("button", { name: "שמירה" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "לנסות שוב" }));
  await waitFor(() => expect(slots()).toHaveValue("16:00"));
  expect(saveMenu).toHaveBeenCalledTimes(1);
});

it("the page was left and the answer was lost: on return, what was typed and the warning", async () => {
  let fail!: () => void;
  vi.mocked(saveMenu).mockReturnValueOnce(
    new Promise((_, reject) => (fail = () => reject(new TypeError("Failed to fetch")))),
  );
  fetchMock.mockResolvedValue(menu("12:00"));
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <AdminMenuEditorPage id="m1" copyFailed={false} />
    </Activity>
  );
  const user = userEvent.setup();
  const { rerender } = renderWithQueries(page("visible"));
  await screen.findByRole("button", { name: "שמירה" });
  await user.clear(slots()!);
  await user.type(slots()!, "15:00");
  await user.click(screen.getByRole("button", { name: "שמירה" }));
  rerender(page("hidden"));
  fail();
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  rerender(page("visible"));
  expect(await screen.findByRole("alert")).toHaveTextContent("לא קיבלנו תשובה");
  expect(slots()).toHaveValue("15:00");
});

it("a menu with orders can't be deleted; one without can", async () => {
  const withOrders = { ...menu("12:00"), orderCount: 1 };
  fetchMock.mockResolvedValueOnce(withOrders).mockResolvedValueOnce(menu("12:00"));
  const first = renderWithQueries(<AdminMenuEditorPage id="m1" copyFailed={false} />);
  await screen.findByRole("button", { name: "שמירה" });
  expect(screen.queryByRole("button", { name: "מחיקת התפריט" })).not.toBeInTheDocument();
  first.unmount();
  renderWithQueries(<AdminMenuEditorPage id="m1" copyFailed={false} />);
  expect(await screen.findByRole("button", { name: "מחיקת התפריט" })).toBeInTheDocument();
});

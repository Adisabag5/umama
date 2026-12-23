// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { fetchMenuForEditor } from "@/browser/admin-api";
import { AdminReadFailed } from "@/core/admin-queries";
import type { AdminMenuForEditor } from "@/core/admin-views";
import { menuErrorText } from "@/i18n/admin-he";
import { renderWithQueries } from "@/testing/admin-queries";
import { saveMenu } from "./actions";
import { MenuEditorView } from "./menu-editor-view";

vi.mock("@/browser/admin-api", () => ({ fetchMenuForEditor: vi.fn() }));
vi.mock("./actions", () => ({ saveMenu: vi.fn(), deleteMenu: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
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
const slots = () => screen.queryByLabelText("שעות איסוף (שורה לכל אחת)");

async function saveSlots(value: string) {
  const user = userEvent.setup();
  renderWithQueries(<MenuEditorView id="m1" copyFailed={false} />);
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
    error: { code: "items_not_saved", values: { pickup_slots: "15:00" } },
  });
  fetchMock.mockResolvedValueOnce(menu("12:00")).mockRejectedValue(readFailed);
  await saveSlots("15:00");
  expect(await screen.findByText(menuErrorText.items_not_saved)).toBeInTheDocument();
  expect(slots()).toHaveValue("15:00");
});

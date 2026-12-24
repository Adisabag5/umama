// @vitest-environment jsdom
import { Activity } from "react";
import { onlineManager } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchDish } from "@/browser/admin-api";
import { AdminReadFailed } from "@/core/admin-queries";
import type { AdminDishForEdit } from "@/core/admin-views";
import { renderWithQueries } from "@/testing/admin-queries";
import { saveDish } from "./actions";
import { AdminDishEditorPage } from "./admin-dish-editor-page";
import { PhotoStorageProvider } from "@/components/photo-storage";

vi.mock("@/browser/admin-api", () => ({ fetchDish: vi.fn() }));
vi.mock("./actions", () => ({ saveDish: vi.fn(), deleteDish: vi.fn() }));
vi.mock("@/browser/supabase/client", () => ({ browserSupabase: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
const fetchMock = vi.mocked(fetchDish);

const dish = (price_agorot: number): AdminDishForEdit => ({
  id: "d1",
  category: "mains",
  name_he: "עוף",
  name_en: "Chicken",
  note_he: "",
  note_en: "",
  description_he: "",
  description_en: "",
  price_agorot,
  photo_url: null,
  active: true,
  sort_order: 0,
});
// By role: a hidden field can't be seen or used.
const price = () => screen.queryByRole("textbox", { name: "מחיר רגיל (₪)" });
const saveButton = () => screen.queryByRole("button", { name: "שמירה" });
const retry = () => screen.getByRole("button", { name: "לנסות שוב" });
const SAVED = "נשמר ✓";

function renderPage(justCreated = false) {
  renderWithQueries(
    <PhotoStorageProvider config={{ url: "https://x.supabase.invalid", publishableKey: "k" }}>
      <AdminDishEditorPage id="d1" justCreated={justCreated} />
    </PhotoStorageProvider>,
  );
}

async function savePrice(value: string) {
  const user = userEvent.setup();
  renderPage();
  const input = await screen.findByLabelText("מחיר רגיל (₪)");
  await user.clear(input);
  await user.type(input, value);
  await user.click(screen.getByRole("button", { name: "שמירה" }));
  return user;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.mocked(saveDish).mockReset().mockResolvedValue({ ok: true, data: null });
});
afterEach(() => onlineManager.setOnline(true));

it("after a save, the form shows the saved values", async () => {
  fetchMock.mockResolvedValueOnce(dish(4500)).mockResolvedValue(dish(6000));
  await savePrice("60");
  expect(await screen.findByText("נשמר ✓")).toBeInTheDocument();
  expect(price()).toHaveValue("60");
});

it("saved, but the reload failed: never the old values, says it was saved, and a retry loads it", async () => {
  fetchMock
    .mockResolvedValueOnce(dish(4500))
    .mockRejectedValueOnce(new AdminReadFailed("read_failed"))
    .mockResolvedValue(dish(6000));
  const user = await savePrice("60");
  expect(await screen.findByRole("alert")).toHaveTextContent("השינויים נשמרו");
  expect(price()).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "לנסות שוב" }));
  await waitFor(() => expect(price()).toHaveValue("60"));
});

it("saved, but the connection dropped before the reload: never the old values", async () => {
  fetchMock.mockResolvedValueOnce(dish(4500));
  vi.mocked(saveDish).mockImplementation(() => {
    onlineManager.setOnline(false);
    return Promise.resolve({ ok: true, data: null });
  });
  await savePrice("60");
  expect(await screen.findByRole("alert")).toHaveTextContent("השינויים נשמרו");
  expect(price()).not.toBeInTheDocument();
});

// Sends 60, types 70 while it saves, and then the save is answered.
async function typeWhileSaving() {
  let answer!: () => void;
  vi.mocked(saveDish).mockReturnValueOnce(
    new Promise((resolve) => (answer = () => resolve({ ok: true, data: null }))),
  );
  const user = await savePrice("60");
  await user.clear(price()!);
  await user.type(price()!, "70");
  answer();
  return user;
}

it("typed while saving: kept, and not called saved until it is", async () => {
  fetchMock.mockResolvedValueOnce(dish(4500)).mockResolvedValueOnce(dish(6000));
  const user = await typeWhileSaving();
  await waitFor(() => expect(saveButton()).toBeEnabled());
  expect(price()).toHaveValue("70");
  expect(screen.queryByText(SAVED)).not.toBeInTheDocument();

  fetchMock.mockResolvedValue(dish(7000));
  await user.click(saveButton()!);
  expect(await screen.findByText(SAVED)).toBeInTheDocument();
  expect(price()).toHaveValue("70");
});

it("changed after a save: no longer called saved, until it is changed back", async () => {
  fetchMock.mockResolvedValueOnce(dish(4500)).mockResolvedValue(dish(6000));
  const user = await savePrice("60");
  await screen.findByText(SAVED);
  await user.type(price()!, "5");
  expect(screen.queryByText(SAVED)).not.toBeInTheDocument();
  await user.type(price()!, "{Backspace}");
  expect(screen.getByText(SAVED)).toBeInTheDocument();
});

it("typed while saving, and the reload failed: kept through every retry, which only reads", async () => {
  const failed = new AdminReadFailed("read_failed");
  fetchMock
    .mockResolvedValueOnce(dish(4500))
    .mockRejectedValueOnce(failed)
    .mockRejectedValueOnce(failed)
    .mockResolvedValue({ ...dish(6000), name_he: "עוף חדש" });
  const user = await typeWhileSaving();
  expect(await screen.findByRole("alert")).toHaveTextContent("השינויים נשמרו");
  expect(price()).not.toBeInTheDocument();
  expect(saveButton()).not.toBeInTheDocument();

  await user.click(retry()); // fails again: still nothing to send old values from
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
  expect(await screen.findByRole("alert")).toHaveTextContent("השינויים נשמרו"); // still says so
  expect(price()).not.toBeInTheDocument();
  expect(saveButton()).not.toBeInTheDocument();

  await user.click(retry());
  await waitFor(() => expect(price()).toHaveValue("70"));
  expect(screen.getByLabelText("שם בעברית")).toHaveValue("עוף חדש"); // untouched: the fresh value
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByText(SAVED)).not.toBeInTheDocument();
  expect(saveDish).toHaveBeenCalledTimes(1);
});

it("just created: says saved, until something is changed", async () => {
  fetchMock.mockResolvedValue(dish(4500));
  renderPage(true);
  expect(await screen.findByText(SAVED)).toBeInTheDocument();
  await userEvent.setup().type(price()!, "0");
  expect(screen.queryByText(SAVED)).not.toBeInTheDocument();
});

// More of this in admin-menu-editor/leaving-during-a-save.test.tsx.
it("typed while saving, then left the page: kept on return, and not called saved", async () => {
  let answer!: () => void;
  vi.mocked(saveDish).mockReturnValueOnce(
    new Promise((resolve) => (answer = () => resolve({ ok: true, data: null }))),
  );
  fetchMock.mockResolvedValueOnce(dish(4500)).mockResolvedValue(dish(6000));
  const page = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <PhotoStorageProvider config={{ url: "https://x.supabase.invalid", publishableKey: "k" }}>
        <AdminDishEditorPage id="d1" justCreated={false} />
      </PhotoStorageProvider>
    </Activity>
  );
  const user = userEvent.setup();
  const { rerender } = renderWithQueries(page("visible"));
  await waitFor(() => expect(price()).toHaveValue("45"));
  await user.clear(price()!);
  await user.type(price()!, "60");
  await user.click(saveButton()!);
  await user.clear(price()!);
  await user.type(price()!, "70");
  rerender(page("hidden"));
  answer();
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  rerender(page("visible"));
  await waitFor(() => expect(price()).toHaveValue("70"));
  expect(screen.queryByText(SAVED)).not.toBeInTheDocument();
  expect(saveDish).toHaveBeenCalledTimes(1);
});

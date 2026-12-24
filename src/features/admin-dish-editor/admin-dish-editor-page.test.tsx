// @vitest-environment jsdom
import { onlineManager } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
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
const price = () => screen.queryByLabelText("מחיר רגיל (₪)");

async function savePrice(value: string) {
  const user = userEvent.setup();
  renderWithQueries(
    <PhotoStorageProvider config={{ url: "https://x.supabase.invalid", publishableKey: "k" }}>
      <AdminDishEditorPage id="d1" justCreated={false} />
    </PhotoStorageProvider>,
  );
  const input = await screen.findByLabelText("מחיר רגיל (₪)");
  await user.clear(input);
  await user.type(input, value);
  await user.click(screen.getByRole("button", { name: "שמירה" }));
  return user;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.mocked(saveDish).mockResolvedValue({ ok: true, data: null });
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

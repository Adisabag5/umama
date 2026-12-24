// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { discardDishPhoto, uploadDishPhoto } from "@/browser/supabase/dish-photos";
import { renderWithQueries } from "@/testing/admin-queries";
import { saveDish } from "@/features/admin-dish-editor/actions";
import { PhotoStorageProvider } from "@/components/photo-storage";
import { DishForm } from "./dish-form";

vi.mock("@/features/admin-dish-editor/actions", () => ({ saveDish: vi.fn(), deleteDish: vi.fn() }));
vi.mock("@/browser/image/shrink", () => ({ shrinkPhoto: vi.fn((f: File) => Promise.resolve(f)) }));
vi.mock("@/browser/supabase/dish-photos", () => ({
  uploadDishPhoto: vi.fn(),
  discardDishPhoto: vi.fn(() => Promise.resolve()),
}));

const BUCKET = "https://test-project.supabase.invalid/storage/v1/object/public/dish-photos/";
const config = { url: "https://test-project.supabase.invalid", publishableKey: "k" };

// An upload the test finishes (or fails) when it wants.
function slowUploads() {
  const pending: { resolve: (url: string) => void; reject: (e: Error) => void }[] = [];
  vi.mocked(uploadDishPhoto).mockImplementation(
    () => new Promise<string>((resolve, reject) => pending.push({ resolve, reject })),
  );
  return pending;
}

const file = (name: string) => new File(["x"], name, { type: "image/jpeg" });
const photoUrl = () =>
  (document.getElementsByName("photo_url")[0] as HTMLInputElement | undefined)?.value;

function setup() {
  const user = userEvent.setup();
  const view = renderWithQueries(
    <PhotoStorageProvider config={config}>
      <DishForm dish={null} />
    </PhotoStorageProvider>,
  );
  return { user, ...view };
}

beforeEach(() => {
  vi.mocked(saveDish).mockReset();
  vi.mocked(discardDishPhoto).mockClear();
});

describe("dish photo races (U-09)", () => {
  it("can't save while a photo uploads; uses the photo once it arrives", async () => {
    const uploads = slowUploads();
    const { user } = setup();
    await user.upload(screen.getByLabelText("העלאת תמונה"), file("a.jpg"));

    expect(screen.getByRole("status")).toHaveTextContent("מעלה…");
    const save = screen.getByRole("button", { name: "מחכה לתמונה…" });
    expect(save).toBeDisabled();
    await user.type(screen.getByLabelText("שם בעברית"), "x{Enter}");
    expect(saveDish).not.toHaveBeenCalled();

    uploads[0]!.resolve(`${BUCKET}a.jpg`);
    expect(await screen.findByRole("button", { name: "הוספת המנה" })).toBeEnabled();
    expect(photoUrl()).toBe(`${BUCKET}a.jpg`);
  });

  it("a late upload never brings back a photo that was removed, and its file is discarded", async () => {
    const uploads = slowUploads();
    const { user } = setup();
    await user.upload(screen.getByLabelText("העלאת תמונה"), file("a.jpg"));
    await user.click(screen.getByRole("button", { name: "ביטול ההעלאה" }));
    expect(screen.getByRole("button", { name: "הוספת המנה" })).toBeEnabled();

    uploads[0]!.resolve(`${BUCKET}late.jpg`);
    await vi.waitFor(() =>
      expect(discardDishPhoto).toHaveBeenCalledWith(config, `${BUCKET}late.jpg`),
    );
    expect(photoUrl()).toBe("");
    expect(screen.getByText("אין תמונה")).toBeInTheDocument();
  });

  it("replacing: only the newest upload counts", async () => {
    const uploads = slowUploads();
    const { user } = setup();
    await user.upload(screen.getByLabelText("העלאת תמונה"), file("a.jpg"));
    await user.click(screen.getByRole("button", { name: "ביטול ההעלאה" }));
    await user.upload(screen.getByLabelText("העלאת תמונה"), file("b.jpg"));
    uploads[1]!.resolve(`${BUCKET}b.jpg`);
    await vi.waitFor(() => expect(photoUrl()).toBe(`${BUCKET}b.jpg`));
    uploads[0]!.resolve(`${BUCKET}a.jpg`);
    await vi.waitFor(() => expect(discardDishPhoto).toHaveBeenCalledWith(config, `${BUCKET}a.jpg`));
    expect(photoUrl()).toBe(`${BUCKET}b.jpg`);
  });

  it("a failed upload says so and lets the form save", async () => {
    const uploads = slowUploads();
    const { user } = setup();
    await user.upload(screen.getByLabelText("העלאת תמונה"), file("a.jpg"));
    uploads[0]!.reject(new Error("network"));
    expect(await screen.findByRole("alert")).toHaveTextContent("ההעלאה לא הצליחה");
    expect(screen.getByRole("button", { name: "הוספת המנה" })).toBeEnabled();
    expect(photoUrl()).toBe("");
  });

  it("leaving the page during an upload discards it without touching the closed form", async () => {
    const uploads = slowUploads();
    const { user, unmount } = setup();
    await user.upload(screen.getByLabelText("העלאת תמונה"), file("a.jpg"));
    unmount();
    uploads[0]!.resolve(`${BUCKET}a.jpg`);
    await vi.waitFor(() => expect(discardDishPhoto).toHaveBeenCalledWith(config, `${BUCKET}a.jpg`));
  });
});

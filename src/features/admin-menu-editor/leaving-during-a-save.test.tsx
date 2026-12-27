// @vitest-environment jsdom
import { Activity } from "react";
import { onlineManager } from "@tanstack/react-query";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchMenuForEditor } from "@/browser/admin-api";
import { AdminReadFailed, EDITOR_KEPT_MS } from "@/core/admin-queries";
import type { AdminMenuForEditor } from "@/core/admin-views";
import { adminNoticeText, menuErrorText } from "@/i18n/admin-he";
import { renderWithQueries } from "@/testing/admin-queries";
import { saveMenu } from "./actions";
import { AdminMenuEditorPage } from "./admin-menu-editor-page";

// Next keeps a page that was left, hidden, and shows it again on return
// (Activity). These tests look at what is on the screen after returning.
vi.mock("@/browser/admin-api", () => ({ fetchMenuForEditor: vi.fn() }));
vi.mock("./actions", () => ({ saveMenu: vi.fn(), deleteMenu: vi.fn() }));
vi.mock("next/navigation", async (actual) => ({
  ...(await actual<typeof import("next/navigation")>()),
  notFound: vi.fn(),
}));

type Id = "m1" | "m2";
type Answer = Awaited<ReturnType<typeof saveMenu>>;
const SAVED = "נשמר ✓";
const readFailed = new AdminReadFailed("read_failed");

const menu = (id: Id, slot: string): AdminMenuForEditor => ({
  menu: {
    id,
    friday_date: "2099-01-02",
    order_deadline: "2099-01-01T20:00:00Z",
    pickup_slots: [slot],
    status: "draft",
  },
  items: [],
  dishes: [
    {
      id: "d1",
      category: "mains",
      name_he: "עוף",
      price_agorot: 4500,
      active: true,
      sort_order: 0,
    },
  ],
  orderCount: 0,
});

// What the server has, and how a read of each menu goes.
let stored: Record<Id, string>;
let read: (id: Id, signal?: AbortSignal) => Promise<AdminMenuForEditor>;
const readStored = (id: Id) => Promise.resolve(menu(id, stored[id]));

// Another `visit` is a page Next no longer kept: a new form for the same menu.
function Pages({ open, visit = 1 }: { open: Id | null; visit?: number }) {
  return (["m1", "m2"] as const).map((id) => (
    <Activity key={`${id}-${visit}`} mode={open === id ? "visible" : "hidden"}>
      <section aria-label={id}>
        <AdminMenuEditorPage id={id} copyFailed={false} />
      </section>
    </Activity>
  ));
}
const page = (id: Id = "m1") => within(screen.getByRole("region", { name: id }));
const slots = (id?: Id) => page(id).queryByRole("textbox", { name: "שעות איסוף (שורה לכל אחת)" });
const saveButton = (id?: Id) => page(id).queryByRole("button", { name: "שמירה" });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

// Opens the menu, sends 15:00, and types 16:00 while it saves.
async function typeDuringSave() {
  let answer!: (result: Answer) => void;
  vi.mocked(saveMenu).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const user = userEvent.setup(vi.isFakeTimers() ? { advanceTimers: vi.advanceTimersByTime } : {});
  const { rerender } = renderWithQueries(<Pages open="m1" />);
  const open = (id: Id | null, visit?: number) => rerender(<Pages open={id} visit={visit} />);
  const type = async (value: string, id?: Id) => {
    await waitFor(() => expect(slots(id)).toBeInTheDocument());
    await user.clear(slots(id)!);
    await user.type(slots(id)!, value);
  };
  await type("15:00");
  await user.click(saveButton()!);
  await type("16:00");
  return {
    user,
    open,
    type,
    // The server saves, then answers.
    saves: (result: Answer = { ok: true, data: null }) => {
      stored.m1 = "15:00";
      answer(result);
    },
  };
}

beforeEach(() => {
  stored = { m1: "12:00", m2: "12:00" };
  read = readStored;
  vi.mocked(saveMenu).mockReset();
  vi.mocked(fetchMenuForEditor).mockImplementation((id, signal) => read(id as Id, signal));
});
afterEach(() => {
  vi.useRealTimers();
  onlineManager.setOnline(true);
});

async function expectNewerEdit() {
  await waitFor(() => expect(slots()).toHaveValue("16:00"));
  expect(page().queryByText(SAVED)).not.toBeInTheDocument();
  expect(saveButton()).toBeEnabled();
  expect(saveMenu).toHaveBeenCalledTimes(1);
}

describe("typed during a save, then left the page", () => {
  it("left before the save was answered: the newer edit is there, and not called saved", async () => {
    const { open, saves, user } = await typeDuringSave();
    open(null);
    saves();
    await settle();
    open("m1");
    await expectNewerEdit();

    vi.mocked(saveMenu).mockResolvedValueOnce({ ok: true, data: null });
    stored.m1 = "16:00";
    await user.click(saveButton()!);
    expect(await page().findByText(SAVED)).toBeInTheDocument();
    expect(vi.mocked(saveMenu).mock.lastCall?.[1].get("pickup_slots")).toBe("16:00");
  });

  it.each(["at once", "later"])("left during the refresh, back %s: the same", async (back) => {
    const { open, saves } = await typeDuringSave();
    // Like fetch: never answers here, and stops when the page is left.
    read = (_, signal) =>
      new Promise((__, reject) =>
        signal?.addEventListener("abort", () => reject(new Error("aborted"))),
      );
    const reads = vi.mocked(fetchMenuForEditor).mock.calls.length;
    saves();
    await waitFor(() =>
      expect(vi.mocked(fetchMenuForEditor).mock.calls.length).toBeGreaterThan(reads),
    );
    open(null);
    read = readStored;
    if (back === "later") await settle();
    open("m1");
    await expectNewerEdit();
  });

  it("the reads fail on return: nothing old to send, retries only read, and the edit is kept", async () => {
    const { open, saves, user } = await typeDuringSave();
    open(null);
    saves();
    await settle();
    read = () => Promise.reject(readFailed);
    open("m1");
    for (let failures = 0; failures < 2; failures++) {
      const retry = await page().findByRole("button", { name: "לנסות שוב" });
      expect(slots()).not.toBeInTheDocument();
      expect(saveButton()).not.toBeInTheDocument();
      await user.click(retry);
    }
    read = readStored;
    await user.click(await page().findByRole("button", { name: "לנסות שוב" }));
    await expectNewerEdit();
  });

  it("only the menu row was saved: the dish edits and the warning are there", async () => {
    let answer!: (result: Answer) => void;
    vi.mocked(saveMenu).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const user = userEvent.setup();
    const { rerender } = renderWithQueries(<Pages open="m1" />);
    const dish = () => page().queryByRole("checkbox", { name: "עוף" });
    await waitFor(() => expect(dish()).toBeInTheDocument());
    await user.click(dish()!);
    await user.click(saveButton()!);
    rerender(<Pages open={null} />);
    answer({ ok: false, error: { code: "items_not_saved" } });
    await settle();
    rerender(<Pages open="m1" />);
    expect(await page().findByRole("alert")).toHaveTextContent(menuErrorText.items_not_saved);
    await settle(); // also after the page was read again
    expect(page().getByRole("alert")).toHaveTextContent(menuErrorText.items_not_saved);
    expect(dish()).toBeChecked();
    expect(saveMenu).toHaveBeenCalledTimes(1);
  });

  it("each menu keeps its own edits", async () => {
    const { open, saves, type } = await typeDuringSave();
    open("m2");
    await type("20:00", "m2");
    open(null);
    saves();
    await settle();
    open("m2");
    await waitFor(() => expect(slots("m2")).toHaveValue("20:00"));
    open("m1");
    await expectNewerEdit();
  });

  it("back after the form is no longer kept: it starts from what is saved", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { open, saves } = await typeDuringSave();
    open(null);
    saves();
    await act(() => vi.advanceTimersByTimeAsync(EDITOR_KEPT_MS + 1000));
    open("m1");
    await waitFor(() => expect(slots()).toHaveValue("15:00"));
    expect(page().queryByRole("alert")).not.toBeInTheDocument();
    expect(saveMenu).toHaveBeenCalledTimes(1);
  });
});

// Refreshing is shared, but how a save went belongs to the form that sent it.
describe("another form is open when the save is answered", () => {
  const retry = (id?: Id) => page(id).findByRole("button", { name: "לנסות שוב" });
  const failReads = () => (read = () => Promise.reject(readFailed));

  // It couldn't be read again, and that is all it says.
  async function expectOnlyRefreshFailed(id?: Id) {
    expect(await page(id).findByRole("alert")).toHaveTextContent(adminNoticeText.loadFailedTitle);
    expect(page(id).queryByText(adminNoticeText.savedNotReloadedTitle)).not.toBeInTheDocument();
    // The form is only hidden: its own "saved" may still be in there.
    for (const saved of page(id).queryAllByText(SAVED)) expect(saved).not.toBeVisible();
    expect(saveButton(id)).not.toBeInTheDocument();
  }
  const expectSavedNotReloaded = async (id?: Id) =>
    expect(await page(id).findByRole("alert")).toHaveTextContent(
      adminNoticeText.savedNotReloadedTitle,
    );

  it("its refresh fails: it never says saved, keeps its edits, and a retry only reads", async () => {
    const { open, saves, type, user } = await typeDuringSave();
    open("m2");
    await type("20:00", "m2");
    failReads();
    saves();
    await expectOnlyRefreshFailed("m2");
    await user.click(await retry("m2")); // fails again
    await settle();
    await expectOnlyRefreshFailed("m2");

    read = readStored;
    await user.click(await retry("m2"));
    await waitFor(() => expect(slots("m2")).toHaveValue("20:00"));
    expect(page("m2").queryByRole("alert")).not.toBeInTheDocument();
    expect(page("m2").queryByText(SAVED)).not.toBeInTheDocument();
    open("m1");
    await expectNewerEdit(); // and one save in all
  });

  it("its refresh waits for a connection: the same", async () => {
    const { open, saves, type } = await typeDuringSave();
    open("m2");
    await type("20:00", "m2");
    onlineManager.setOnline(false);
    saves();
    await expectOnlyRefreshFailed("m2");
    act(() => onlineManager.setOnline(true)); // reads again by itself
    await waitFor(() => expect(slots("m2")).toHaveValue("20:00"));
    expect(page("m2").queryByText(SAVED)).not.toBeInTheDocument();
    expect(saveMenu).toHaveBeenCalledTimes(1);
  });

  it("the form that sent it says so when it is opened again and can't be read", async () => {
    const { open, saves } = await typeDuringSave();
    open("m2");
    await waitFor(() => expect(slots("m2")).toBeInTheDocument());
    saves();
    await settle();
    failReads();
    open("m1");
    await expectSavedNotReloaded("m1");
  });

  it.each(["Next no longer kept the page", "the data was no longer kept"])(
    "a newer form for the same menu (%s): not its save",
    async (why) => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const { open, saves, type, user } = await typeDuringSave();
      const visit = why.startsWith("Next") ? 2 : 1;
      open(null);
      if (visit === 1) await act(() => vi.advanceTimersByTimeAsync(EDITOR_KEPT_MS + 1000));
      open("m1", visit);
      await waitFor(() => expect(slots()).toHaveValue("12:00")); // a new form
      await type("17:00");
      failReads();
      saves();
      await expectOnlyRefreshFailed();

      read = readStored;
      await user.click(await retry());
      await waitFor(() => expect(slots()).toHaveValue("17:00"));
      expect(page().queryByText(SAVED)).not.toBeInTheDocument();
      expect(saveMenu).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["first", "last"])("both were sent, and this one is answered %s", async (order) => {
    const { open, saves, type, user } = await typeDuringSave();
    let answer!: (result: Answer) => void;
    vi.mocked(saveMenu).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    open("m2");
    await type("20:00", "m2");
    await user.click(saveButton("m2")!);
    failReads();
    if (order === "last") {
      saves();
      await expectOnlyRefreshFailed("m2");
    }
    answer({ ok: true, data: null });
    await expectSavedNotReloaded("m2");
    if (order === "first") {
      saves();
      await settle();
      await expectSavedNotReloaded("m2"); // the other answer doesn't take it away
    }
    expect(saveMenu).toHaveBeenCalledTimes(2);
  });

  it("a save that was read back is over: a later failed refresh isn't about it", async () => {
    const { open, saves, type, user } = await typeDuringSave();
    open("m2");
    await type("20:00", "m2");
    vi.mocked(saveMenu).mockResolvedValueOnce({ ok: true, data: null });
    stored.m2 = "20:00";
    await user.click(saveButton("m2")!);
    expect(await page("m2").findByText(SAVED)).toBeInTheDocument();
    failReads();
    saves();
    await expectOnlyRefreshFailed("m2");
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DishRow } from "@/core/db-types";
import { fakeDb } from "@/testing/fake-db";
import { getCurrentMenu } from "./current-menu";

vi.mock("@/server/supabase/public", () =>
  import("@/testing/fake-db").then((m) => m.publicModule()),
);
vi.mock("next/cache", () => import("@/testing/next-mocks").then((m) => m.nextCache()));

const dish = (id: string, category: DishRow["category"], sort_order: number): DishRow => ({
  id,
  category,
  name_he: `${id}-he`,
  name_en: `${id}-en`,
  note_he: "",
  note_en: "",
  description_he: "",
  description_en: "",
  price_agorot: 4500,
  photo_url: null,
  active: true,
  sort_order,
  created_at: "2026-12-01T00:00:00Z",
});

const menu = {
  id: "menu",
  friday_date: "2026-12-18",
  order_deadline: "2026-12-16T20:00:00Z",
  pickup_slots: ["12:00–13:00"],
  status: "open",
};
const items = [
  { price_agorot: null, sort_order: 1, dishes: dish("salad", "salads", 0) },
  { price_agorot: 5000, sort_order: 2, dishes: dish("chicken", "mains", 0) },
  { price_agorot: null, sort_order: 1, dishes: dish("beef", "mains", 5) },
];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-15T10:00:00Z"), toFake: ["Date"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
});

describe("getCurrentMenu", () => {
  it("is null when no menu is published", async () => {
    fakeDb({ tables: { menus: { select: { data: [] } } } });
    expect(await getCurrentMenu()).toBeNull();
  });

  it("asks for the published menus from today (Israel time) on", async () => {
    const db = fakeDb({ tables: { menus: { select: { data: [] } } } });
    await getCurrentMenu();
    expect(db.queries[0]?.filters).toEqual(
      expect.arrayContaining([
        ["in", "status", ["open", "closed"]],
        ["gte", "friday_date", "2026-12-15"],
        ["order", "friday_date", { ascending: true }],
      ]),
    );
  });

  it("orders dishes by group, then menu order, with this week's price and portions left", async () => {
    fakeDb({
      tables: { menus: { select: { data: [menu] } }, menu_items: { select: { data: items } } },
      rpc: { menu_portions_left: { data: [{ dish_id: "beef", portions_left: 3 }] } },
    });
    const current = await getCurrentMenu();
    expect(current?.ordersOpen).toBe(true);
    expect(current?.dishes.map((d) => [d.id, d.priceAgorot, d.portionsLeft])).toEqual([
      ["beef", 4500, 3],
      ["chicken", 5000, null],
      ["salad", 4500, null],
    ]);
    expect(current?.dishes[0]?.name).toEqual({ he: "beef-he", en: "beef-en" });
  });

  it("reads only the columns the page shows (U-14)", async () => {
    const db = fakeDb({
      tables: { menus: { select: { data: [menu] } }, menu_items: { select: { data: items } } },
    });
    await getCurrentMenu();
    for (const { columns } of db.columnsRead) {
      expect(String(columns)).not.toMatch(/(^|[\s,(])\*/);
    }
    expect(db.columnsRead.find((r) => r.table === "menu_items")?.columns).not.toMatch(
      /active|created_at/,
    );
  });

  it("is closed for orders after the deadline, or when Adi closed it", async () => {
    vi.setSystemTime(new Date("2026-12-16T20:00:00Z"));
    fakeDb({
      tables: { menus: { select: { data: [menu] } }, menu_items: { select: { data: [] } } },
    });
    expect((await getCurrentMenu())?.ordersOpen).toBe(false);

    vi.setSystemTime(new Date("2026-12-15T10:00:00Z"));
    fakeDb({
      tables: {
        menus: { select: { data: [{ ...menu, status: "closed" }] } },
        menu_items: { select: { data: [] } },
      },
    });
    expect((await getCurrentMenu())?.ordersOpen).toBe(false);
  });

  it("moves on to next week's open menu once this week's takes no more orders", async () => {
    const next = {
      ...menu,
      id: "next",
      friday_date: "2026-12-25",
      order_deadline: "2026-12-23T20:00:00Z",
    };
    const shown = async (menus: unknown[]) => {
      fakeDb({
        tables: { menus: { select: { data: menus } }, menu_items: { select: { data: [] } } },
      });
      const current = await getCurrentMenu();
      return [current?.id, current?.ordersOpen];
    };
    expect(await shown([menu, next])).toEqual(["menu", true]);
    expect(await shown([{ ...menu, status: "closed" }, next])).toEqual(["next", true]);

    vi.setSystemTime(new Date("2026-12-16T20:00:00Z")); // this week's deadline
    expect(await shown([menu, next])).toEqual(["next", true]);
    // Next week's isn't open yet: this week's stays, closed.
    expect(await shown([menu, { ...next, status: "closed" }])).toEqual(["menu", false]);
  });

  it("still shows the menu when portions left can't be loaded", async () => {
    fakeDb({
      tables: { menus: { select: { data: [menu] } }, menu_items: { select: { data: items } } },
      rpc: { menu_portions_left: { error: { message: "boom" } } },
    });
    const current = await getCurrentMenu();
    expect(current?.dishes.every((d) => d.portionsLeft === null)).toBe(true);
  });

  it("fails loudly when the menu can't be loaded", async () => {
    fakeDb({ tables: { menus: { select: { error: { message: "down" } } } } });
    // The thrown message names the operation only; the provider's text is
    // never in it or in the log (U-10).
    await expect(getCurrentMenu()).rejects.toThrow("getCurrentMenu.menu failed");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("down");
  });
});

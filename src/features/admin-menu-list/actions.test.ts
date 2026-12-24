import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN, NOT_ADMIN, SIGNED_OUT } from "@/testing/fake-supabase";
import { RedirectError } from "@/testing/next-mocks";
import { createMenu } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const DISH = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const FAR_FRIDAY = "2099-01-02";

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createMenu", () => {
  it("needs a Friday", async () => {
    const db = fakeDb(ADMIN);
    expect(await createMenu(form({ friday_date: "2099-01-01" }))).toMatchObject({
      ok: false,
      error: { code: "not_friday" },
    });
    expect(db.queries).toEqual([]);
  });

  it("creates nothing when the latest menu can't be read (U-02)", async () => {
    const db = fakeDb({ ...ADMIN, tables: { menus: { select: { error: { message: "boom" } } } } });
    expect(await createMenu(form({ friday_date: FAR_FRIDAY, copy: "on" }))).toMatchObject({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(db.writes()).toEqual([]);
  });

  it("refuses a Friday that has passed", async () => {
    const db = fakeDb(ADMIN);
    expect(await createMenu(form({ friday_date: "2020-01-03" }))).toMatchObject({
      ok: false,
      error: { code: "date_passed" },
    });
    expect(db.writes()).toEqual([]);
  });

  it("refuses signed-out visitors and non-admins", async () => {
    for (const who of [SIGNED_OUT, NOT_ADMIN]) {
      const db = fakeDb(who);
      await expect(createMenu(form({ friday_date: FAR_FRIDAY }))).rejects.toBeInstanceOf(
        RedirectError,
      );
      expect(db.writes()).toEqual([]);
    }
  });

  it("creates a hidden draft closing Wednesday 22:00, copies the last menu, opens the editor", async () => {
    const db = fakeDb({
      ...ADMIN,
      tables: {
        menus: {
          select: { data: { id: "last", pickup_slots: ["10:00–11:00"] } },
          insert: { data: { id: MENU } },
        },
        menu_items: {
          select: {
            data: [
              { dish_id: DISH, price_agorot: 5000, portion_limit: 4, sort_order: 0, dishes: {} },
            ],
          },
        },
      },
    });
    await expect(createMenu(form({ friday_date: FAR_FRIDAY, copy: "on" }))).rejects.toEqual(
      new RedirectError(`/admin/menus/${MENU}`),
    );
    const [menu, items] = db.writes();
    expect(menu).toMatchObject({
      table: "menus",
      operation: "insert",
      values: {
        friday_date: FAR_FRIDAY,
        order_deadline: "2098-12-31T20:00:00.000Z", // Wednesday 22:00 Israel time
        pickup_slots: ["10:00–11:00"],
        status: "draft",
      },
    });
    expect(items).toMatchObject({
      table: "menu_items",
      operation: "insert",
      values: [
        { menu_id: MENU, dish_id: DISH, price_agorot: 5000, portion_limit: 4, sort_order: 0 },
      ],
    });
  });

  describe("copying last week's dishes (U-05)", () => {
    const last = { id: "last", pickup_slots: ["10:00–11:00"] };
    const copied = [
      { dish_id: DISH, price_agorot: 5000, portion_limit: 4, sort_order: 0, dishes: {} },
    ];
    const run = () => createMenu(form({ friday_date: FAR_FRIDAY, copy: "on" }));

    it("creates nothing when last week's dishes can't be read", async () => {
      const db = fakeDb({
        ...ADMIN,
        tables: {
          menus: { select: { data: last } },
          menu_items: { select: { error: { message: "boom" } } },
        },
      });
      expect(await run()).toMatchObject({ ok: false, error: { code: "save_failed" } });
      expect(db.writes()).toEqual([]);
    });

    it("an empty last menu is copied as an empty menu", async () => {
      const db = fakeDb({
        ...ADMIN,
        tables: {
          menus: { select: { data: last }, insert: { data: { id: MENU } } },
          menu_items: { select: { data: [] } },
        },
      });
      await expect(run()).rejects.toEqual(new RedirectError(`/admin/menus/${MENU}`));
      expect(db.writes().map((w) => [w.table, w.operation])).toEqual([["menus", "insert"]]);
    });

    it("undoes the new menu when the dishes can't be copied", async () => {
      const db = fakeDb({
        ...ADMIN,
        tables: {
          menus: {
            select: { data: last },
            insert: { data: { id: MENU } },
            delete: { data: [{ id: MENU }] },
          },
          menu_items: { select: { data: copied }, insert: { error: { message: "boom" } } },
        },
      });
      expect(await run()).toMatchObject({ ok: false, error: { code: "copy_failed" } });
      expect(db.writes().map((w) => [w.table, w.operation])).toEqual([
        ["menus", "insert"],
        ["menu_items", "insert"],
        ["menus", "delete"],
      ]);
      expect(db.writes()[2]?.filters).toContainEqual(["eq", "id", MENU]);
    });

    it("if the undo fails too, opens the new menu and says its dishes weren't copied", async () => {
      fakeDb({
        ...ADMIN,
        tables: {
          menus: {
            select: { data: last },
            insert: { data: { id: MENU } },
            delete: { error: { message: "boom" } },
          },
          menu_items: { select: { data: copied }, insert: { error: { message: "boom" } } },
        },
      });
      await expect(run()).rejects.toEqual(new RedirectError(`/admin/menus/${MENU}?copy=failed`));
    });
  });

  it("puts 'already has a menu' next to the date (U-08)", async () => {
    fakeDb({
      ...ADMIN,
      tables: { menus: { insert: { error: { message: "dup", code: "23505" } } } },
    });
    const result = await createMenu(form({ friday_date: FAR_FRIDAY }));
    expect(result.ok === false && result.error.fieldErrors).toEqual({
      friday_date: ["menu_exists"],
    });
  });

  it("says so when the Friday already has a menu", async () => {
    fakeDb({
      ...ADMIN,
      tables: { menus: { insert: { error: { message: "dup", code: "23505" } } } },
    });
    expect(await createMenu(form({ friday_date: FAR_FRIDAY }))).toMatchObject({
      ok: false,
      error: { code: "menu_exists" },
    });
  });
});

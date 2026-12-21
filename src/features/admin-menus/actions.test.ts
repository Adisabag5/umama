import { revalidatePath, updateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN, NOT_ADMIN, SIGNED_OUT } from "@/testing/fake-supabase";
import { RedirectError } from "@/testing/next-mocks";
import { createMenu, deleteMenu, saveMenu } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/cache", () => import("@/testing/next-mocks").then((m) => m.nextCache()));
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const DISH = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const FAR_FRIDAY = "2099-01-02";

function form(fields: Record<string, string>, dishes: string[] = []) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  for (const id of dishes) {
    f.append("dish", id);
    f.set(`price_${id}`, "");
    f.set(`limit_${id}`, "10");
  }
  return f;
}
const editor = (status: string, dishes: string[] = [DISH]) =>
  form({ order_deadline: "2099-01-01T22:00", pickup_slots: "12:00–13:00", status }, dishes);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createMenu", () => {
  it("needs a Friday", async () => {
    const db = fakeDb(ADMIN);
    expect(await createMenu(null, form({ friday_date: "2099-01-01" }))).toMatchObject({
      ok: false,
      error: { code: "not_friday" },
    });
    expect(db.queries).toEqual([]);
  });

  it("creates nothing when the latest menu can't be read (U-02)", async () => {
    const db = fakeDb({ ...ADMIN, tables: { menus: { select: { error: { message: "boom" } } } } });
    expect(await createMenu(null, form({ friday_date: FAR_FRIDAY, copy: "on" }))).toMatchObject({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(db.writes()).toEqual([]);
  });

  it("refuses a Friday that has passed", async () => {
    const db = fakeDb(ADMIN);
    expect(await createMenu(null, form({ friday_date: "2020-01-03" }))).toMatchObject({
      ok: false,
      error: { code: "date_passed" },
    });
    expect(db.writes()).toEqual([]);
  });

  it("refuses signed-out visitors and non-admins", async () => {
    for (const who of [SIGNED_OUT, NOT_ADMIN]) {
      const db = fakeDb(who);
      await expect(createMenu(null, form({ friday_date: FAR_FRIDAY }))).rejects.toBeInstanceOf(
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
    await expect(createMenu(null, form({ friday_date: FAR_FRIDAY, copy: "on" }))).rejects.toEqual(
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
    const run = () => createMenu(null, form({ friday_date: FAR_FRIDAY, copy: "on" }));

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

  it("puts 'already has a menu' next to the date, and keeps the date (U-08)", async () => {
    fakeDb({
      ...ADMIN,
      tables: { menus: { insert: { error: { message: "dup", code: "23505" } } } },
    });
    const result = await createMenu(null, form({ friday_date: FAR_FRIDAY }));
    expect(result?.ok === false && result.error.fieldErrors).toEqual({
      friday_date: ["menu_exists"],
    });
    expect(result?.ok === false && result.error.values).toEqual({ friday_date: FAR_FRIDAY });
  });

  it("says so when the Friday already has a menu", async () => {
    fakeDb({
      ...ADMIN,
      tables: { menus: { insert: { error: { message: "dup", code: "23505" } } } },
    });
    expect(await createMenu(null, form({ friday_date: FAR_FRIDAY }))).toMatchObject({
      ok: false,
      error: { code: "menu_exists" },
    });
  });
});

describe("saveMenu", () => {
  it("puts a dish's bad limit next to that dish's limit field, and keeps the form (U-08)", async () => {
    const OTHER = "1a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
    fakeDb(ADMIN);
    const f = editor("open", [DISH, OTHER]);
    f.set(`limit_${OTHER}`, "-3");
    const result = await saveMenu(MENU, null, f);
    expect(result).toMatchObject({ ok: false, error: { code: "bad_limit" } });
    expect(result?.ok === false && result.error.fieldErrors).toEqual({
      [`limit_${OTHER}`]: ["bad_limit"],
    });
    expect(result?.ok === false && result.error.values).toMatchObject({
      dish: [DISH, OTHER],
      [`limit_${OTHER}`]: "-3",
      pickup_slots: "12:00–13:00",
    });
  });

  it("can't open a menu without dishes", async () => {
    const db = fakeDb(ADMIN);
    expect(await saveMenu(MENU, null, editor("open", []))).toMatchObject({
      ok: false,
      error: { code: "open_without_dishes" },
    });
    expect(db.queries).toEqual([]);
  });

  it("refuses signed-out visitors and non-admins", async () => {
    for (const who of [SIGNED_OUT, NOT_ADMIN]) {
      const db = fakeDb(who);
      await expect(saveMenu(MENU, null, editor("open"))).rejects.toBeInstanceOf(RedirectError);
      expect(db.writes()).toEqual([]);
    }
  });

  const menuSaved = { menus: { update: { data: [{ id: MENU }] } } };

  it("saves the menu and its dishes, and refreshes the public page", async () => {
    const db = fakeDb({ ...ADMIN, tables: menuSaved });
    expect(await saveMenu(MENU, null, editor("open"))).toEqual({ ok: true, data: null });
    // The chosen dishes are saved before the others are removed, so a failure
    // part-way never leaves a menu with fewer dishes than either version.
    expect(db.writes().map((w) => [w.table, w.operation])).toEqual([
      ["menus", "update"],
      ["menu_items", "upsert"],
      ["menu_items", "delete"],
    ]);
    expect(db.writes()[1]?.values).toEqual([
      { menu_id: MENU, dish_id: DISH, price_agorot: null, portion_limit: 10, sort_order: 0 },
    ]);
    expect(updateTag).toHaveBeenCalledWith("menu");
    expect(revalidatePath).toHaveBeenCalledWith("/admin", "layout");
  });

  // U-06: the menu row is saved first. If the dishes then fail, the saved
  // part is already live, so the caches are refreshed anyway (this test
  // used to expect no refresh).
  it("refreshes the caches when the menu saved but its dishes didn't", async () => {
    fakeDb({
      ...ADMIN,
      tables: { ...menuSaved, menu_items: { upsert: { error: { message: "boom" } } } },
    });
    expect(await saveMenu(MENU, null, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "items_not_saved" },
    });
    expect(updateTag).toHaveBeenCalledWith("menu");
    expect(revalidatePath).toHaveBeenCalledWith("/admin", "layout");
  });

  it("also when removing dropped dishes fails", async () => {
    fakeDb({
      ...ADMIN,
      tables: { ...menuSaved, menu_items: { delete: { error: { message: "boom" } } } },
    });
    expect(await saveMenu(MENU, null, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "items_not_saved" },
    });
    expect(updateTag).toHaveBeenCalledWith("menu");
  });

  it("refreshes nothing when nothing was saved", async () => {
    const db = fakeDb({ ...ADMIN, tables: { menus: { update: { error: { message: "boom" } } } } });
    expect(await saveMenu(MENU, null, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(db.writes().map((w) => w.table)).toEqual(["menus"]);
    expect(updateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("touches no dishes when the menu doesn't exist", async () => {
    const db = fakeDb({ ...ADMIN, tables: { menus: { update: { data: [] } } } });
    expect(await saveMenu(MENU, null, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "bad_menu" },
    });
    expect(db.writes().map((w) => w.table)).toEqual(["menus"]);
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe("deleteMenu", () => {
  it("deletes nothing when the order count fails or is missing (U-02)", async () => {
    for (const answer of [{ error: { message: "boom" } }, { count: null }]) {
      const db = fakeDb({ ...ADMIN, tables: { orders: { select: answer } } });
      expect(await deleteMenu(MENU)).toMatchObject({ ok: false, error: { code: "delete_failed" } });
      expect(db.writes()).toEqual([]);
    }
  });

  it("can't delete a menu with orders", async () => {
    const db = fakeDb({ ...ADMIN, tables: { orders: { select: { count: 2 } } } });
    expect(await deleteMenu(MENU)).toMatchObject({ ok: false, error: { code: "menu_has_orders" } });
    expect(db.writes()).toEqual([]);
  });

  it("refuses a non-admin", async () => {
    const db = fakeDb(NOT_ADMIN);
    await expect(deleteMenu(MENU)).rejects.toBeInstanceOf(RedirectError);
    expect(db.writes()).toEqual([]);
  });

  it("deletes an empty menu and goes back to the list", async () => {
    const db = fakeDb({ ...ADMIN, tables: { orders: { select: { count: 0 } } } });
    await expect(deleteMenu(MENU)).rejects.toEqual(new RedirectError("/admin/menus"));
    expect(db.writes()).toMatchObject([{ table: "menus", operation: "delete" }]);
  });
});

import { updateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN, NOT_ADMIN, SIGNED_OUT } from "@/testing/fake-supabase";
import { RedirectError } from "@/testing/next-mocks";
import { deleteMenu, saveMenu } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/cache", () => import("@/testing/next-mocks").then((m) => m.nextCache()));
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const DISH = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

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

describe("saveMenu", () => {
  it("puts a dish's bad limit next to that dish's limit field (U-08)", async () => {
    const OTHER = "1a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
    fakeDb(ADMIN);
    const f = editor("open", [DISH, OTHER]);
    f.set(`limit_${OTHER}`, "-3");
    const result = await saveMenu(MENU, f);
    expect(result).toMatchObject({ ok: false, error: { code: "bad_limit" } });
    expect(result.ok === false && result.error.fieldErrors).toEqual({
      [`limit_${OTHER}`]: ["bad_limit"],
    });
  });

  it("can't open a menu without dishes", async () => {
    const db = fakeDb(ADMIN);
    expect(await saveMenu(MENU, editor("open", []))).toMatchObject({
      ok: false,
      error: { code: "open_without_dishes" },
    });
    expect(db.queries).toEqual([]);
  });

  it("refuses signed-out visitors and non-admins", async () => {
    for (const who of [SIGNED_OUT, NOT_ADMIN]) {
      const db = fakeDb(who);
      await expect(saveMenu(MENU, editor("open"))).rejects.toBeInstanceOf(RedirectError);
      expect(db.writes()).toEqual([]);
    }
  });

  const menuSaved = { menus: { update: { data: [{ id: MENU }] } } };

  it("saves the menu and its dishes, and refreshes the public page", async () => {
    const db = fakeDb({ ...ADMIN, tables: menuSaved });
    expect(await saveMenu(MENU, editor("open"))).toEqual({ ok: true, data: null });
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
  });

  // U-06: the menu row is saved first. If the dishes then fail, the saved
  // part is already live, so the caches are refreshed anyway (this test
  // used to expect no refresh).
  it("refreshes the public page when the menu saved but its dishes didn't", async () => {
    fakeDb({
      ...ADMIN,
      tables: { ...menuSaved, menu_items: { upsert: { error: { message: "boom" } } } },
    });
    expect(await saveMenu(MENU, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "items_not_saved" },
    });
    expect(updateTag).toHaveBeenCalledWith("menu");
  });

  it("also when removing dropped dishes fails", async () => {
    fakeDb({
      ...ADMIN,
      tables: { ...menuSaved, menu_items: { delete: { error: { message: "boom" } } } },
    });
    expect(await saveMenu(MENU, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "items_not_saved" },
    });
    expect(updateTag).toHaveBeenCalledWith("menu");
  });

  it("refreshes nothing when nothing was saved", async () => {
    const db = fakeDb({ ...ADMIN, tables: { menus: { update: { error: { message: "boom" } } } } });
    expect(await saveMenu(MENU, editor("open"))).toMatchObject({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(db.writes().map((w) => w.table)).toEqual(["menus"]);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("touches no dishes when the menu doesn't exist", async () => {
    const db = fakeDb({ ...ADMIN, tables: { menus: { update: { data: [] } } } });
    expect(await saveMenu(MENU, editor("open"))).toMatchObject({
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

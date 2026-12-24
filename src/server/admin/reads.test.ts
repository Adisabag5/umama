import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN, type FakeSupabaseOptions } from "@/testing/fake-supabase";
import { getDish, listDishes } from "./dishes/queries";
import { getMenuForEditor, listMenus } from "./menus/queries";
import { listMenuChoices, listOrders } from "./orders";
import { requireAdmin } from "./session";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

// U-02: a failed read must never look like "no data". Admin reads throw, so
// the page shows its error screen (with "try again") instead of an empty list
// or an editor that is missing rows — saving that editor would delete them.

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const boom = { error: { message: "connection reset", code: "08006" } };
const menuRow = {
  id: MENU,
  friday_date: "2099-01-02",
  order_deadline: "2099-01-01T20:00:00Z",
  pickup_slots: ["12:00–13:00"],
  status: "open",
  created_at: "x",
};

function db(tables: FakeSupabaseOptions["tables"]) {
  return fakeDb({ ...ADMIN, tables });
}

const editorOk = {
  menus: { select: { data: menuRow } },
  menu_items: { select: { data: [] } },
  dishes: { select: { data: [] } },
  orders: { select: { count: 0 } },
} as const;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getMenuForEditor", () => {
  it("returns an empty menu as empty (a real empty result)", async () => {
    db(editorOk);
    expect(await getMenuForEditor(await requireAdmin(), MENU)).toMatchObject({
      items: [],
      dishes: [],
      orderCount: 0,
    });
  });

  it("returns null for a menu that doesn't exist", async () => {
    db({ ...editorOk, menus: { select: { data: null } } });
    expect(await getMenuForEditor(await requireAdmin(), MENU)).toBeNull();
  });

  for (const table of ["menus", "menu_items", "dishes", "orders"] as const) {
    it(`throws when the ${table} read fails, instead of showing partial data`, async () => {
      db({ ...editorOk, [table]: { select: boom } });
      await expect(getMenuForEditor(await requireAdmin(), MENU)).rejects.toThrow(
        "getMenuForEditor failed",
      );
    });
  }

  it("throws when every read fails", async () => {
    db({
      menus: { select: boom },
      menu_items: { select: boom },
      dishes: { select: boom },
      orders: { select: boom },
    });
    await expect(getMenuForEditor(await requireAdmin(), MENU)).rejects.toThrow(
      "getMenuForEditor failed",
    );
  });

  it("never treats a missing order count as zero", async () => {
    db({ ...editorOk, orders: { select: { count: null } } });
    await expect(getMenuForEditor(await requireAdmin(), MENU)).rejects.toThrow(
      "getMenuForEditor failed",
    );
  });

  it("logs no provider message", async () => {
    db({
      ...editorOk,
      menu_items: { select: { error: { message: "phone +972501234567", code: "08006" } } },
    });
    await expect(getMenuForEditor(await requireAdmin(), MENU)).rejects.toThrow();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("+972501234567");
  });
});

describe("admin lists", () => {
  const cases = [
    ["listMenus", async () => listMenus(await requireAdmin()), "menus"],
    ["listMenuChoices", async () => listMenuChoices(await requireAdmin()), "menus"],
    ["listOrders", async () => listOrders(await requireAdmin(), MENU), "orders"],
    ["listDishes", async () => listDishes(await requireAdmin()), "dishes"],
    ["getDish", async () => getDish(await requireAdmin(), MENU), "dishes"],
  ] as const;

  for (const [name, read, table] of cases) {
    it(`${name} throws when its read fails`, async () => {
      db({ [table]: { select: boom } });
      await expect(read()).rejects.toThrow(`${name} failed`);
    });
  }

  it("an empty list is still an empty list", async () => {
    db({ dishes: { select: { data: [] } }, menus: { select: { data: [] } } });
    expect(await listDishes(await requireAdmin())).toEqual([]);
    expect(await listMenus(await requireAdmin())).toEqual([]);
  });
});

describe("columns (U-14)", () => {
  it("the orders list never reads Adi's private notes about a client", async () => {
    const fake = db({ orders: { select: { data: [] } } });
    await listOrders(await requireAdmin(), MENU);
    const columns = String(fake.columnsRead.find((r) => r.table === "orders")?.columns);
    expect(/clients\(([^)]*)\)/.exec(columns)?.[1]).toBe("phone");
  });

  it('every admin read names its columns — no select("*")', async () => {
    const fake = db({ ...editorOk, orders: { select: { data: [], count: 0 } } });
    await Promise.all([
      getMenuForEditor(await requireAdmin(), MENU),
      listMenus(await requireAdmin()),
      listMenuChoices(await requireAdmin()),
      listOrders(await requireAdmin(), MENU),
      listDishes(await requireAdmin()),
      getDish(await requireAdmin(), MENU),
    ]);
    expect(fake.columnsRead.length).toBeGreaterThanOrEqual(9);
    for (const { columns } of fake.columnsRead) {
      expect(columns).toEqual(expect.any(String));
      expect(String(columns)).not.toMatch(/(^|[\s,(])\*/);
    }
  });
});

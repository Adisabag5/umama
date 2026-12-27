import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getDish } from "@/app/api/admin/dishes/[id]/route";
import { GET as getDishes } from "@/app/api/admin/dishes/route";
import { GET as getMenu } from "@/app/api/admin/menus/[id]/route";
import { GET as getMenus } from "@/app/api/admin/menus/route";
import { GET as getOrders } from "@/app/api/admin/orders/route";
import { menusPageSchema, ordersPageSchema } from "@/core/schemas/admin-views";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN } from "@/testing/fake-supabase";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

// The admin's read endpoints. The proxy doesn't cover /api, so each must
// refuse anyone but the admin by itself (CA-2).
const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const LATER = "8f9c2a3e-1b2c-4d5e-8f90-123456789abd";
const request = (path: string) => new NextRequest(`https://umama.test${path}`);
const withId = (id: string) => ({ params: Promise.resolve({ id }) });
const endpoints = [
  ["orders", () => getOrders(request("/api/admin/orders"))],
  ["menus", () => getMenus()],
  ["dishes", () => getDishes()],
  ["one menu", () => getMenu(request("/x"), withId(MENU))],
  ["one dish", () => getDish(request("/x"), withId(MENU))],
] as const;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe.each(endpoints)("%s", (_name, get) => {
  it("tells a signed-out caller nothing and reads nothing", async () => {
    const db = fakeDb();
    const response = await get();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "signed_out" });
    expect(db.queries).toEqual([]);
  });

  it("refuses a signed-in account that isn't an admin, and signs it out", async () => {
    const db = fakeDb({ ...ADMIN, isAdmin: false });
    const response = await get();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "not_admin" });
    expect(db.queries).toEqual([]);
    expect(db.auth.signOut).toHaveBeenCalled();
  });

  it("a failed read is an error, never empty data, and quotes nothing (U-02)", async () => {
    const boom = { select: { error: { message: "phone +972501234567", code: "08006" } } };
    fakeDb({ ...ADMIN, tables: { menus: boom, dishes: boom, orders: boom, menu_items: boom } });
    const response = await get();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "read_failed" });
  });
});

describe("the admin check itself failing", () => {
  it("lets nobody in, but doesn't end the session", async () => {
    const db = fakeDb({ ...ADMIN, rpc: { is_admin: { error: { message: "timeout" } } } });
    const response = await getDishes();
    expect(response.status).toBe(503);
    expect(db.queries).toEqual([]);
    expect(db.auth.signOut).not.toHaveBeenCalled();
  });
});

describe("answers", () => {
  const menus = [
    { id: LATER, friday_date: "2099-01-09", status: "draft" },
    { id: MENU, friday_date: "2099-01-02", status: "open" },
  ];

  it("orders: the nearest Friday, or the one asked for; never cached over HTTP", async () => {
    fakeDb({
      ...ADMIN,
      tables: { menus: { select: { data: menus } }, orders: { select: { data: [] } } },
    });
    const nearest = await getOrders(request("/api/admin/orders"));
    expect(nearest.headers.get("cache-control")).toBe("private, no-store");
    expect(ordersPageSchema.parse(await nearest.json()).menuId).toBe(MENU);
    const picked = await getOrders(request(`/api/admin/orders?menu=${LATER}`));
    expect(ordersPageSchema.parse(await picked.json()).menuId).toBe(LATER);
    const noId = await getOrders(request("/api/admin/orders?menu=invalid"));
    expect(ordersPageSchema.parse(await noId.json()).menuId).toBe(MENU);
  });

  it("menus: with no menus yet, still suggests a Friday", async () => {
    fakeDb({ ...ADMIN, tables: { menus: { select: { data: [] } } } });
    const body = menusPageSchema.parse(await (await getMenus()).json());
    expect(body.menus).toEqual([]);
    expect(body.suggestedFriday).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it("404 for an id that isn't one (no read) and for a row that isn't there", async () => {
    const db = fakeDb({ ...ADMIN, tables: { dishes: { select: { data: null } } } });
    expect((await getDish(request("/x"), withId("nope"))).status).toBe(404);
    expect(db.queries).toEqual([]);
    expect((await getDish(request("/x"), withId(MENU))).status).toBe(404);
  });
});

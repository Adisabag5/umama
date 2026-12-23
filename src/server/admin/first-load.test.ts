import { beforeEach, expect, it, vi } from "vitest";
import { adminKeys } from "@/core/admin-queries";
import type { AdminOrdersPage } from "@/core/admin-views";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN } from "@/testing/fake-supabase";
import { readFirstLoad } from "./first-load";
import { requireAdmin } from "./session";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

const NEAREST = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const LATER = "8f9c2a3e-1b2c-4d5e-8f90-123456789abd";
const menus = [
  { id: LATER, friday_date: "2099-01-09", status: "draft" },
  { id: NEAREST, friday_date: "2099-01-02", status: "open" },
];

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

it.each([
  ["no Friday picked: the nearest", null, NEAREST],
  ["a picked Friday, under the key its page reads", LATER, LATER],
])("%s", async (_name, picked, shown) => {
  fakeDb({
    ...ADMIN,
    tables: {
      menus: { select: { data: menus } },
      orders: { select: { data: [] } },
      dishes: { select: { data: [] } },
    },
  });
  const { queries } = await readFirstLoad(await requireAdmin(), picked);
  expect(queries.map((q) => q.queryKey)).toEqual([
    adminKeys.orders(picked),
    adminKeys.menus,
    adminKeys.dishes,
  ]);
  expect((queries[0]?.state.data as AdminOrdersPage).menuId).toBe(shown);
});

it("a read that fails is left out, never handed over as empty (U-02)", async () => {
  fakeDb({
    ...ADMIN,
    tables: {
      menus: { select: { data: menus } },
      orders: { select: { error: { message: "down" } } },
      dishes: { select: { data: [] } },
    },
  });
  const { queries } = await readFirstLoad(await requireAdmin(), null);
  expect(queries.map((q) => q.queryKey)).toEqual([adminKeys.menus, adminKeys.dishes]);
});

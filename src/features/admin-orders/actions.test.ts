import { revalidatePath, updateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderStatus } from "@/core/db-types";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN, NOT_ADMIN, SIGNED_OUT } from "@/testing/fake-supabase";
import { RedirectError } from "@/testing/next-mocks";
import { setOrderStatus } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/cache", () => import("@/testing/next-mocks").then((m) => m.nextCache()));
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

const ORDER = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("setOrderStatus", () => {
  it("rejects a status that doesn't exist", async () => {
    const db = fakeDb(ADMIN);
    expect(await setOrderStatus(ORDER, "refunded" as OrderStatus)).toMatchObject({
      ok: false,
      error: { code: "bad_input" },
    });
    expect(db.queries).toEqual([]);
  });

  it("refuses signed-out visitors and non-admins", async () => {
    for (const who of [SIGNED_OUT, NOT_ADMIN]) {
      const db = fakeDb(who);
      await expect(setOrderStatus(ORDER, "paid")).rejects.toBeInstanceOf(RedirectError);
      expect(db.writes()).toEqual([]);
    }
  });

  it("saves the status and refreshes the orders and the public menu", async () => {
    const db = fakeDb({ ...ADMIN, tables: { orders: { update: { data: [{ id: ORDER }] } } } });
    expect(await setOrderStatus(ORDER, "cancelled")).toEqual({ ok: true, data: null });
    expect(db.writes()).toEqual([
      {
        table: "orders",
        operation: "update",
        values: { status: "cancelled" },
        filters: [["eq", "id", ORDER], ["select", "id"], ["returns"]],
      },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/admin");
    expect(updateTag).toHaveBeenCalledWith("menu");
  });

  it("refuses to restore a cancelled order whose portions were taken (U-01)", async () => {
    // The database refuses it (supabase/migrations/0004); the order stays cancelled.
    fakeDb({
      ...ADMIN,
      tables: { orders: { update: { error: { message: "sold_out", code: "P0001" } } } },
    });
    expect(await setOrderStatus(ORDER, "new")).toEqual({ ok: false, error: { code: "sold_out" } });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("says so when no order was updated", async () => {
    // e.g. the order id doesn't exist, or the access rules hid it.
    fakeDb({ ...ADMIN, tables: { orders: { update: { data: [] } } } });
    expect(await setOrderStatus(ORDER, "paid")).toEqual({
      ok: false,
      error: { code: "not_found" },
    });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("reports a failed save", async () => {
    fakeDb({ ...ADMIN, tables: { orders: { update: { error: { message: "boom" } } } } });
    expect(await setOrderStatus(ORDER, "paid")).toEqual({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(updateTag).not.toHaveBeenCalled();
  });
});

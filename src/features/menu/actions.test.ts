import { updateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { placeOrder } from "./actions";

vi.mock("@/server/supabase/admin", () => import("@/testing/fake-db").then((m) => m.adminModule()));
const forwardedFor = vi.hoisted(() => ({ value: null as string | null }));
vi.mock("next/headers", () => ({
  headers: () =>
    Promise.resolve(
      new Headers(forwardedFor.value ? { "x-forwarded-for": forwardedFor.value } : {}),
    ),
}));
vi.mock("next/cache", () => import("@/testing/next-mocks").then((m) => m.nextCache()));

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";
const REQUEST = "5d6e7f80-1a2b-4c3d-8e4f-5a6b7c8d9e0f";
const DISH = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const order = {
  lang: "en",
  requestId: REQUEST,
  menuId: MENU,
  name: "Dana",
  phone: "050-123-4567",
  pickupSlot: "12:00–13:00",
  notes: "",
  website: "",
  items: [{ dishId: DISH, quantity: 2 }],
  expectedTotal: 9000,
};
const saved = {
  number: 7,
  total_agorot: 9000,
  changed: false,
  items: [{ name_he: "עוף", name_en: "Chicken", quantity: 2, unit_price_agorot: 4500 }],
};

// The order as the order form sends it (hidden dish/quantity pairs).
function orderForm(o: Record<string, unknown>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(o)) {
    if (key === "items") {
      for (const item of value as { dishId: string; quantity: number }[]) {
        form.append("dish", item.dishId);
        form.append("quantity", String(item.quantity));
      }
    } else form.append(key, String(value));
  }
  return form;
}

beforeEach(() => {
  forwardedFor.value = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("placeOrder", () => {
  it("saves nothing when the form is wrong", async () => {
    const db = fakeDb();
    expect(await placeOrder(null, orderForm({ ...order, phone: "123" }))).toEqual({
      ok: false,
      error: { code: "invalid_phone" },
    });
    expect(db.rpcCalls).toEqual([]);
  });

  it("saves nothing for a bot that filled the trap field", async () => {
    const db = fakeDb();
    // toEqual, not toMatchObject: the reply must not name the trap field.
    expect(await placeOrder(null, orderForm({ ...order, website: "http://spam" }))).toEqual({
      ok: false,
      error: { code: "invalid_order" },
    });
    expect(db.rpcCalls).toEqual([]);
  });

  it("sends dishes and quantities to place_order(), which prices the order and compares the total the client saw", async () => {
    const db = fakeDb({
      rpc: { place_order: { data: saved } },
      tables: { menus: { select: { data: { friday_date: "2026-12-18" } } } },
    });
    const result = await placeOrder(null, orderForm(order));
    expect(db.rpcCalls).toEqual([
      {
        name: "place_order",
        args: {
          p_menu_id: MENU,
          p_phone: "+972501234567",
          p_name: "Dana",
          p_pickup_slot: "12:00–13:00",
          p_notes: "",
          p_items: [{ dish_id: DISH, quantity: 2 }],
          p_request_id: REQUEST,
          p_visitor: null,
          p_expected_total: 9000,
        },
      },
    ]);
    expect(result).toMatchObject({ ok: true, data: { number: 7, totalAgorot: 9000 } });
    const url = result.ok ? (result.data.whatsappUrl ?? "") : "";
    expect(url).toMatch(/^https:\/\/wa\.me\/972500000000\?text=/);
    const text = decodeURIComponent(url.split("text=")[1] ?? "");
    expect(text).toContain("New order #7");
    expect(updateTag).toHaveBeenCalledWith("menu");
  });

  it("tells the database which connection is ordering, never its address", async () => {
    const visitor = async (address: string) => {
      forwardedFor.value = address;
      const db = fakeDb({ rpc: { place_order: { data: saved } } });
      await placeOrder(null, orderForm(order));
      return (db.rpcCalls[0]?.args as { p_visitor: string }).p_visitor;
    };
    const first = await visitor("203.0.113.7");
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(await visitor("203.0.113.7, 10.0.0.1")).toBe(first);
    expect(await visitor("203.0.113.8")).not.toBe(first);
  });

  it("says when an earlier try was saved without the latest changes", async () => {
    fakeDb({ rpc: { place_order: { data: { ...saved, changed: true } } } });
    expect(await placeOrder(null, orderForm(order))).toMatchObject({
      ok: true,
      data: { number: 7, changed: true },
    });
  });

  it("writes the WhatsApp message in Hebrew for a Hebrew order, from the dictionary (U-17)", async () => {
    fakeDb({
      rpc: { place_order: { data: saved } },
      tables: { menus: { select: { data: { friday_date: "2026-12-18" } } } },
    });
    const result = await placeOrder(null, orderForm({ ...order, lang: "he" }));
    const url = result.ok ? (result.data.whatsappUrl ?? "") : "";
    const text = decodeURIComponent(url.split("text=")[1] ?? "");
    expect(text).toContain("הזמנה חדשה #7");
    expect(text).toContain("• 2 × עוף — 90\u00a0₪");
  });

  it("puts nothing personal in the WhatsApp link (U-11)", async () => {
    fakeDb({ rpc: { place_order: { data: saved } } });
    const result = await placeOrder(null, orderForm({ ...order, notes: "no nuts" }));
    const url = decodeURIComponent(result.ok ? (result.data.whatsappUrl ?? "") : "");
    expect(url).toContain("#7");
    for (const personal of ["Dana", "050-123-4567", "501234567", "no nuts", "12:00–13:00"]) {
      expect(url).not.toContain(personal);
    }
  });

  it("saves nothing without the total the client saw", async () => {
    const db = fakeDb();
    for (const expectedTotal of ["abc", "-1", "1.5"]) {
      expect(await placeOrder(null, orderForm({ ...order, expectedTotal }))).toEqual({
        ok: false,
        error: { code: "invalid_order" },
      });
    }
    const form = orderForm(order);
    form.delete("expectedTotal");
    expect(await placeOrder(null, form)).toEqual({ ok: false, error: { code: "invalid_order" } });
    expect(db.rpcCalls).toEqual([]);
  });

  // The client's page shows an old menu: the answer brings the menu as it is now.
  it.each([
    ["menu_closed", "menu_closed", true],
    ["sold_out", "sold_out", true],
    ["unknown_dish", "sold_out", true],
    ["price_changed", "price_changed", true],
    ["bad_pickup_slot", "bad_pickup_slot", true],
    ["too_many_orders", "too_many_orders", false],
    ["connection_busy", "connection_busy", false],
    ["something unexpected", "server_error", false],
  ])("turns the database's %s into %s (new menu: %s)", async (message, code, newMenu) => {
    fakeDb({ rpc: { place_order: { error: { message } } } });
    expect(await placeOrder(null, orderForm(order))).toEqual({ ok: false, error: { code } });
    expect(vi.mocked(updateTag).mock.calls).toEqual(newMenu ? [["menu"]] : []);
  });

  it("answers gently when the database can't be reached", async () => {
    fakeDb({
      rpc: {
        place_order: () => {
          throw new Error("fetch failed");
        },
      },
    });
    expect(await placeOrder(null, orderForm(order))).toEqual({
      ok: false,
      error: { code: "server_error" },
    });
  });

  it("logs only an operation and a code when the order fails — no name, phone or notes (U-10)", async () => {
    const leaky = `new row for client Dana, phone +972501234567, notes no nuts`;
    fakeDb({ rpc: { place_order: { error: { message: leaky, code: "23514" } } } });
    expect(await placeOrder(null, orderForm({ ...order, notes: "no nuts" }))).toEqual({
      ok: false,
      error: { code: "server_error" },
    });
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    for (const secret of ["Dana", "+972501234567", "050-123-4567", "no nuts"]) {
      expect(logged).not.toContain(secret);
    }
    expect(vi.mocked(console.error).mock.calls).toEqual([
      ['{"level":"error","operation":"placeOrder","code":"23514"}'],
    ]);
  });

  it("logs no exception text when Supabase can't be reached (U-10)", async () => {
    const db = fakeDb();
    db.client.rpc.mockImplementationOnce(() => Promise.reject(new Error("fetch failed for Dana")));
    expect(await placeOrder(null, orderForm(order))).toEqual({
      ok: false,
      error: { code: "server_error" },
    });
    expect(vi.mocked(console.error).mock.calls).toEqual([
      ['{"level":"error","operation":"placeOrder","code":"unreachable"}'],
    ]);
  });
});

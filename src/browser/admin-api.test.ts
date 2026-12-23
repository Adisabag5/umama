import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDish, fetchDishes, fetchOrdersPage } from "./admin-api";

const { signal } = new AbortController();
const answer = (body: unknown, status = 200) => {
  const fake = vi.fn(() =>
    Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status })),
  );
  vi.stubGlobal("fetch", fake);
  return fake;
};
const blocked = globalThis.fetch;
afterEach(() => vi.stubGlobal("fetch", blocked));

describe("admin reads from the browser", () => {
  it("asks for the picked Friday", async () => {
    const fake = answer({ menus: [], menuId: null, orders: [] });
    await fetchOrdersPage("m 1", signal);
    expect(fake).toHaveBeenCalledWith("/api/admin/orders?menu=m%201", expect.anything());
  });

  it.each(["signed_out", "not_admin", "read_failed"])("throws the code %s", async (code) => {
    answer({ error: code }, 401);
    await expect(fetchDishes(signal)).rejects.toMatchObject({ code });
  });

  it("an unexpected answer is a failed read, never empty data", async () => {
    answer([{ id: "d1" }]);
    await expect(fetchDishes(signal)).rejects.toMatchObject({ code: "read_failed" });
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("<html>", { status: 502 })));
    await expect(fetchDishes(signal)).rejects.toMatchObject({ code: "read_failed" });
  });

  it("a dish that isn't there is null; a missing list is a failure", async () => {
    answer(undefined, 404);
    expect(await fetchDish("d1", signal)).toBeNull();
    await expect(fetchDishes(signal)).rejects.toMatchObject({ code: "read_failed" });
  });
});

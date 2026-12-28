// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveCart, savedCart } from "./saved-cart";

const KEY = "umama.cart";

// The module as it is after a page reload.
async function reloaded() {
  vi.resetModules();
  return import("./saved-cart");
}

afterEach(() => {
  vi.restoreAllMocks();
  saveCart("m", {});
});

describe("saved cart", () => {
  it("survives a page reload, for its own menu only", async () => {
    saveCart("m", { c: 2 });
    const page = await reloaded();
    expect(page.savedCart("m")).toEqual({ c: 2 });
    expect(page.savedCart("next week")).toEqual({});
  });

  it.each(["not json", '{"menuId":"m","cart":{"c":"2"}}', '{"menuId":"m","cart":{"c":-1}}', "[]"])(
    "counts %s in storage as no cart",
    async (stored) => {
      sessionStorage.setItem(KEY, stored);
      expect((await reloaded()).savedCart("m")).toEqual({});
    },
  );

  it("still works on the page when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    saveCart("m", { c: 1 });
    expect(savedCart("m")).toEqual({ c: 1 });
  });
});

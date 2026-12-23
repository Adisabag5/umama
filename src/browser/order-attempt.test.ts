// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { UUID } from "@/core/schemas/fields";
import { currentOrderAttempt, endOrderAttempt } from "./order-attempt";

afterEach(() => {
  vi.restoreAllMocks();
  endOrderAttempt();
});

describe("order attempt id", () => {
  it("stays the same until the order is confirmed", () => {
    const id = currentOrderAttempt();
    expect(id).toMatch(UUID);
    expect(currentOrderAttempt()).toBe(id);
    endOrderAttempt();
    expect(currentOrderAttempt()).not.toBe(id);
  });

  it("survives a page reload", async () => {
    const id = currentOrderAttempt();
    vi.resetModules();
    const reloaded = await import("./order-attempt");
    expect(reloaded.currentOrderAttempt()).toBe(id);
  });

  it("still works on the page when storage is blocked", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(blocked);
    const id = currentOrderAttempt();
    expect(currentOrderAttempt()).toBe(id);
    endOrderAttempt();
    expect(currentOrderAttempt()).not.toBe(id);
  });
});

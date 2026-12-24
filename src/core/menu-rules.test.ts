import { describe, expect, it } from "vitest";
import { fail, ok } from "./action-result";
import { canDeleteMenu, menuChanged } from "./menu-rules";
import { MENU_ERRORS } from "./schemas/admin-menu";

it("a menu can be deleted only while nobody ordered from it", () => {
  expect(canDeleteMenu(0)).toBe(true);
  expect(canDeleteMenu(1)).toBe(false);
});

describe("a save changed the menu", () => {
  it("when it worked", () => expect(menuChanged(ok(null))).toBe(true));
  it("when only its dishes weren't saved", () =>
    expect(menuChanged(fail("items_not_saved"))).toBe(true));
  it.each(MENU_ERRORS.filter((code) => code !== "items_not_saved"))("not after %s", (code) =>
    expect(menuChanged(fail(code))).toBe(false),
  );
});

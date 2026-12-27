import { expect, it } from "vitest";
import { pickedMenuId } from "./admin-queries";

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";

it("keeps a menu's id", () => {
  expect(pickedMenuId(MENU)).toBe(MENU);
});

it.each([
  ["missing", null],
  ["empty", ""],
  ["not an id", "invalid"],
  ["an id with something after it", `${MENU}0`],
])("%s: no Friday picked", (_name, menu) => {
  expect(pickedMenuId(menu)).toBeNull();
});

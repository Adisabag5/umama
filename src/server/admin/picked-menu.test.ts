import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { passPickedMenu, PICKED_MENU_HEADER } from "./picked-menu";

const MENU = "8f9c2a3e-1b2c-4d5e-8f90-123456789abc";

// What the panel layout gets, when the visitor also sent the header themselves.
function pickedFor(path: string) {
  const headers = { [PICKED_MENU_HEADER]: "sent-by-the-visitor" };
  const request = new NextRequest(`https://umama.test${path}`, { headers });
  passPickedMenu(request);
  return request.headers.get(PICKED_MENU_HEADER);
}

it("passes on the Friday picked in the orders page's address", () => {
  expect(pickedFor(`/admin?menu=${MENU}`)).toBe(MENU);
});

it.each(["/admin", "/admin?menu=", "/admin?menu=אבג", `/admin/menus?menu=${MENU}`])(
  "%s: no picked Friday, whatever the visitor sent",
  (path) => {
    expect(pickedFor(path)).toBeNull();
  },
);

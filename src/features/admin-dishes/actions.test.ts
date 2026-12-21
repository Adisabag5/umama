import { updateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "@/testing/fake-db";
import { ADMIN, NOT_ADMIN, SIGNED_OUT } from "@/testing/fake-supabase";
import { RedirectError } from "@/testing/next-mocks";
import { deleteDish, saveDish } from "./actions";

vi.mock("@/server/supabase/server", () =>
  import("@/testing/fake-db").then((m) => m.serverModule()),
);
vi.mock("next/cache", () => import("@/testing/next-mocks").then((m) => m.nextCache()));
vi.mock("next/navigation", () => import("@/testing/next-mocks").then((m) => m.nextNavigation()));

const DISH = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const OWN_PHOTO =
  "https://test-project.supabase.invalid/storage/v1/object/public/dish-photos/a.jpg";

function dishForm(change: Record<string, string> = {}) {
  const fields = {
    category: "mains",
    name_he: "עוף",
    name_en: "Chicken",
    price: "45",
    sort_order: "0",
    photo_url: "",
    photo_url_before: "",
    active: "on",
    ...change,
  };
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("saveDish", () => {
  it("sends a signed-out visitor to sign in and saves nothing", async () => {
    const db = fakeDb(SIGNED_OUT);
    await expect(saveDish(DISH, null, dishForm())).rejects.toEqual(
      new RedirectError("/admin/login"),
    );
    expect(db.writes()).toEqual([]);
  });

  it("signs out a user who isn't an admin and saves nothing", async () => {
    const db = fakeDb(NOT_ADMIN);
    await expect(saveDish(DISH, null, dishForm())).rejects.toEqual(
      new RedirectError("/admin/login?error=not_admin"),
    );
    expect(db.auth.signOut).toHaveBeenCalled();
    expect(db.writes()).toEqual([]);
  });

  it("checks the admin before reading the form", async () => {
    const db = fakeDb(SIGNED_OUT);
    await expect(saveDish(DISH, null, dishForm({ price: "free" }))).rejects.toEqual(
      new RedirectError("/admin/login"),
    );
    expect(db.writes()).toEqual([]);
  });

  it("returns the first problem with the form, before touching any table", async () => {
    const db = fakeDb(ADMIN);
    const result = await saveDish(DISH, null, dishForm({ price: "free" }));
    expect(result).toMatchObject({ ok: false, error: { code: "bad_price" } });
    // Keyed by the form's input name, so the form shows it next to "price" (U-08).
    expect(result?.ok === false && result.error.fieldErrors).toEqual({ price: ["bad_price"] });
    expect(db.queries).toEqual([]);
  });

  it("sends back what was typed, so the form keeps it (U-08)", async () => {
    fakeDb(ADMIN);
    const result = await saveDish(DISH, null, dishForm({ price: "free", name_he: "עוף בתנור" }));
    expect(result?.ok === false && result.error.values).toMatchObject({
      price: "free",
      name_he: "עוף בתנור",
      category: "mains",
    });
  });

  it("puts a refused photo next to the photo field (U-08)", async () => {
    fakeDb(ADMIN);
    const result = await saveDish(
      null,
      null,
      dishForm({ photo_url: "https://evil.example/x.jpg" }),
    );
    expect(result?.ok === false && result.error.fieldErrors).toEqual({ photo_url: ["bad_photo"] });
  });

  it("checks the admin once per save", async () => {
    const db = fakeDb({ ...ADMIN, tables: { dishes: { update: { data: { id: DISH } } } } });
    await saveDish(DISH, null, dishForm({ photo_url: OWN_PHOTO }));
    expect(db.auth.getUser).toHaveBeenCalledTimes(1);
  });

  it("saves an existing dish and refreshes the public menu", async () => {
    const db = fakeDb({ ...ADMIN, tables: { dishes: { update: { data: { id: DISH } } } } });
    const result = await saveDish(DISH, null, dishForm({ photo_url: OWN_PHOTO }));
    expect(result).toEqual({ ok: true, data: null });
    expect(db.writes()).toMatchObject([
      {
        table: "dishes",
        operation: "update",
        values: { name_he: "עוף", price_agorot: 4500, photo_url: OWN_PHOTO, active: true },
      },
    ]);
    expect(db.writes()[0]?.filters).toContainEqual(["eq", "id", DISH]);
    expect(updateTag).toHaveBeenCalledWith("menu");
  });

  it("adds a new dish, then opens it", async () => {
    const db = fakeDb({ ...ADMIN, tables: { dishes: { insert: { data: { id: DISH } } } } });
    await expect(saveDish(null, null, dishForm())).rejects.toEqual(
      new RedirectError(`/admin/dishes/${DISH}?new=1`),
    );
    expect(db.writes().map((w) => [w.table, w.operation])).toEqual([["dishes", "insert"]]);
  });

  it("refuses a photo from anywhere but Umama's storage", async () => {
    const db = fakeDb(ADMIN);
    const result = await saveDish(
      DISH,
      null,
      dishForm({ photo_url: "https://evil.example/x.jpg" }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "bad_photo" } });
    expect(db.writes()).toEqual([]);
  });

  // U-04: which photos a dish may have is decided on the server, from the
  // stored row — never from a "previous photo" the browser sends.
  const STORAGE = "https://test-project.supabase.invalid/storage/v1/object/public/dish-photos/";
  const LEGACY = "https://upload.wikimedia.org/wikipedia/commons/x.jpg";
  const storedPhoto = (photo_url: string | null) => ({
    ...ADMIN,
    tables: { dishes: { select: { data: { photo_url } }, update: { data: { id: DISH } } } },
  });

  it("accepts a photo uploaded to Umama's storage", async () => {
    const photo = `${STORAGE}0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d.jpg`;
    const db = fakeDb(storedPhoto(null));
    expect(await saveDish(DISH, null, dishForm({ photo_url: photo }))).toEqual({
      ok: true,
      data: null,
    });
    expect(db.writes()[0]?.values).toMatchObject({ photo_url: photo });
  });

  it("keeps an old outside photo the dish already has", async () => {
    const db = fakeDb(storedPhoto(LEGACY));
    expect(await saveDish(DISH, null, dishForm({ photo_url: LEGACY }))).toEqual({
      ok: true,
      data: null,
    });
    expect(db.writes()[0]?.values).toMatchObject({ photo_url: LEGACY });
  });

  it("refuses an outside photo the dish doesn't have, whatever the form claims came before", async () => {
    const db = fakeDb(storedPhoto("https://upload.wikimedia.org/wikipedia/commons/other.jpg"));
    const result = await saveDish(
      DISH,
      null,
      dishForm({
        photo_url: "https://evil.example/x.jpg",
        photo_url_before: "https://evil.example/x.jpg",
      }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "bad_photo" } });
    expect(db.writes()).toEqual([]);
  });

  it("refuses any outside photo on a new dish", async () => {
    const db = fakeDb(ADMIN);
    const result = await saveDish(
      null,
      null,
      dishForm({ photo_url: LEGACY, photo_url_before: LEGACY }),
    );
    expect(result).toMatchObject({ ok: false, error: { code: "bad_photo" } });
    expect(db.writes()).toEqual([]);
  });

  for (const [why, url] of [
    [
      "a look-alike host",
      "https://test-project.supabase.invalid.evil.example/storage/v1/object/public/dish-photos/a.jpg",
    ],
    [
      "another bucket",
      "https://test-project.supabase.invalid/storage/v1/object/public/other/a.jpg",
    ],
    ["a path that climbs out", `${STORAGE}../other/a.jpg`],
    ["an encoded climb", `${STORAGE}..%2Fother%2Fa.jpg`],
    ["a folder inside the bucket", `${STORAGE}x/a.jpg`],
    ["a query string", `${STORAGE}a.jpg?download=1`],
    ["plain http", STORAGE.replace("https", "http") + "a.jpg"],
    ["not a URL", "dish-photos/a.jpg"],
  ] as const) {
    it(`refuses a storage photo with ${why}`, async () => {
      const db = fakeDb(storedPhoto(null));
      expect(await saveDish(DISH, null, dishForm({ photo_url: url }))).toMatchObject({
        ok: false,
        error: { code: "bad_photo" },
      });
      expect(db.writes()).toEqual([]);
    });
  }

  it("saves nothing when the stored photo can't be read", async () => {
    const db = fakeDb({ ...ADMIN, tables: { dishes: { select: { error: { message: "boom" } } } } });
    expect(await saveDish(DISH, null, dishForm({ photo_url: LEGACY }))).toMatchObject({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(db.writes()).toEqual([]);
  });

  it("reports a failed save without refreshing anything", async () => {
    fakeDb({ ...ADMIN, tables: { dishes: { update: { error: { message: "boom" } } } } });
    expect(await saveDish(DISH, null, dishForm())).toMatchObject({
      ok: false,
      error: { code: "save_failed" },
    });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("rejects a malformed dish id", async () => {
    const db = fakeDb(ADMIN);
    expect(await saveDish("1 or 1=1", null, dishForm())).toMatchObject({
      ok: false,
      error: { code: "bad_dish" },
    });
    expect(db.queries).toEqual([]);
  });
});

describe("deleteDish", () => {
  it("sends a signed-out visitor to sign in and deletes nothing", async () => {
    const db = fakeDb(SIGNED_OUT);
    await expect(deleteDish(DISH)).rejects.toBeInstanceOf(RedirectError);
    expect(db.writes()).toEqual([]);
  });

  it("refuses a user who isn't an admin", async () => {
    const db = fakeDb(NOT_ADMIN);
    await expect(deleteDish(DISH)).rejects.toEqual(
      new RedirectError("/admin/login?error=not_admin"),
    );
    expect(db.writes()).toEqual([]);
  });

  it("deletes nothing when the 'was it ordered?' check fails (U-02)", async () => {
    for (const answer of [{ error: { message: "boom" } }, { count: null }]) {
      const db = fakeDb({ ...ADMIN, tables: { order_items: { select: answer } } });
      expect(await deleteDish(DISH)).toMatchObject({ ok: false, error: { code: "delete_failed" } });
      expect(db.writes()).toEqual([]);
    }
  });

  it("deletes nothing when the dish's photo can't be read (U-02)", async () => {
    const db = fakeDb({
      ...ADMIN,
      tables: {
        order_items: { select: { count: 0 } },
        dishes: { select: { error: { message: "boom" } } },
      },
    });
    expect(await deleteDish(DISH)).toMatchObject({ ok: false, error: { code: "delete_failed" } });
    expect(db.writes()).toEqual([]);
  });

  it("can't delete a dish someone ordered", async () => {
    const db = fakeDb({ ...ADMIN, tables: { order_items: { select: { count: 3 } } } });
    expect(await deleteDish(DISH)).toMatchObject({ ok: false, error: { code: "dish_ordered" } });
    expect(db.writes()).toEqual([]);
  });

  it("takes the dish off menus, deletes it and its photo, then goes back to the list", async () => {
    const db = fakeDb({
      ...ADMIN,
      tables: {
        order_items: { select: { count: 0 } },
        dishes: { select: { data: { photo_url: OWN_PHOTO } } },
      },
    });
    await expect(deleteDish(DISH)).rejects.toEqual(new RedirectError("/admin/dishes"));
    expect(db.writes().map((w) => [w.table, w.operation])).toEqual([
      ["menu_items", "delete"],
      ["dishes", "delete"],
    ]);
    expect(db.removedPhotos).toEqual([["a.jpg"]]);
    expect(updateTag).toHaveBeenCalledWith("menu");
  });
});

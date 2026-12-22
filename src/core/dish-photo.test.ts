import { describe, expect, it } from "vitest";
import { dishPhotoName } from "./dish-photo";

const SUPABASE = "https://abc.supabase.co";
const BUCKET = `${SUPABASE}/storage/v1/object/public/dish-photos/`;

describe("dishPhotoName", () => {
  it("names an uploaded photo", () => {
    expect(dishPhotoName(`${BUCKET}0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d.jpg`, SUPABASE)).toBe(
      "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d.jpg",
    );
  });

  it.each([
    ["another host", "https://evil.example/storage/v1/object/public/dish-photos/a.jpg"],
    [
      "a look-alike host",
      "https://abc.supabase.co.evil.example/storage/v1/object/public/dish-photos/a.jpg",
    ],
    [
      "user info",
      "https://abc.supabase.co@evil.example/storage/v1/object/public/dish-photos/a.jpg",
    ],
    ["plain http", "http://abc.supabase.co/storage/v1/object/public/dish-photos/a.jpg"],
    ["another bucket", `${SUPABASE}/storage/v1/object/public/other/a.jpg`],
    ["a private path", `${SUPABASE}/storage/v1/object/dish-photos/a.jpg`],
    ["a climb", `${BUCKET}../other/a.jpg`],
    ["an encoded climb", `${BUCKET}..%2Fother.jpg`],
    ["a folder", `${BUCKET}x/a.jpg`],
    ["a query", `${BUCKET}a.jpg?x=1`],
    ["a hash", `${BUCKET}a.jpg#x`],
    ["the bucket itself", BUCKET],
    ["dots", `${BUCKET}..`],
    ["not a URL", "a.jpg"],
  ])("refuses %s", (_why, url) => {
    expect(dishPhotoName(url, SUPABASE)).toBeNull();
  });
});

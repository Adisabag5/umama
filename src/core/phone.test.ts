import { describe, expect, it } from "vitest";
import { formatIsraeliMobile, normalizeIsraeliMobile } from "./phone";

describe("normalizeIsraeliMobile", () => {
  it.each([
    "050-123-4567",
    "0501234567",
    "050 123 4567",
    "(050) 123-4567",
    "+972 50 123 4567",
    "+972501234567",
    "972501234567",
    "00972501234567",
    "+972 050 123 4567",
  ])("accepts %s", (input) => {
    expect(normalizeIsraeliMobile(input)).toBe("+972501234567");
  });

  it.each([
    "",
    "02-123-4567", // a landline
    "050-123-456", // too short
    "050-123-45678", // too long
    "+1 212 555 0100", // not Israeli
    "050-ABC-4567",
    "501234567", // no leading 0 or country code
  ])("rejects %j", (input) => {
    expect(normalizeIsraeliMobile(input)).toBeNull();
  });
});

describe("formatIsraeliMobile", () => {
  it("writes the number the way people read it", () => {
    expect(formatIsraeliMobile("+972501234567")).toBe("050-123-4567");
  });
});

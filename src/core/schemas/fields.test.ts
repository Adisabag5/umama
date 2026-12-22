import { describe, expect, it } from "vitest";
import { adminId } from "./fields";

describe("adminId (U-13)", () => {
  const id = adminId("bad");
  it.each([
    "8f9c2a3e-1b2c-4d5e-8f90-123456789abc",
    "8F9C2A3E-1B2C-4D5E-8F90-123456789ABC",
    "00000000-0000-0000-0000-000000000000",
  ])("accepts the uuid %s", (value) => {
    expect(id.safeParse(value).success).toBe(true);
  });

  it.each([
    ["36 hyphens", "-".repeat(36)],
    ["no hyphens", "8f9c2a3e1b2c4d5e8f90123456789abcdefa"],
    ["hyphens in the wrong places", "8f9c2a3e1-b2c-4d5e-8f90-123456789abc"],
    ["one character short", "8f9c2a3e-1b2c-4d5e-8f90-123456789ab"],
    ["not hex", "8f9c2a3e-1b2c-4d5e-8f90-123456789abz"],
    ["spaces around", " 8f9c2a3e-1b2c-4d5e-8f90-123456789abc"],
    ["empty", ""],
  ])("refuses %s", (_label, value) => {
    expect(id.safeParse(value)).toMatchObject({
      success: false,
      error: { issues: [{ message: "bad" }] },
    });
  });
});

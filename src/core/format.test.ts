import { describe, expect, it } from "vitest";
import { formatDeadline, formatFriday, formatPrice } from "./format";

// U-17: money is formatted the local way (Intl), from integer agorot.
// Hebrew puts ₪ after the number, with a no-break space (\u00a0); there are
// no direction marks, so server and browser render the same text.
describe("formatPrice", () => {
  it("shows whole shekels without decimals", () => {
    expect(formatPrice(4500, "en")).toBe("₪45");
    expect(formatPrice(0, "en")).toBe("₪0");
    expect(formatPrice(4500, "he")).toBe("45\u00a0₪");
  });
  it("shows agorot with two decimals", () => {
    expect(formatPrice(4550, "en")).toBe("₪45.50");
    expect(formatPrice(4505, "en")).toBe("₪45.05");
    expect(formatPrice(4550, "he")).toBe("45.50\u00a0₪");
  });
  it("groups thousands", () => {
    expect(formatPrice(123400, "en")).toBe("₪1,234");
    expect(formatPrice(123450, "he")).toBe("1,234.50\u00a0₪");
  });
  it("has no direction marks (RTL pages place it themselves)", () => {
    expect(formatPrice(4500, "he")).not.toMatch(/[\u200e\u200f\u061c]/);
  });
});

describe("formatDeadline", () => {
  // 20:00 UTC on a winter Wednesday is 22:00 in Israel (UTC+2).
  it("is in Israel time, in the page's language", () => {
    expect(formatDeadline("2026-12-16T20:00:00Z", "he")).toBe("יום רביעי 22:00");
    expect(formatDeadline("2026-12-16T20:00:00Z", "en")).toBe("Wednesday 22:00");
  });
  it("follows summer time (UTC+3)", () => {
    expect(formatDeadline("2026-07-15T19:00:00Z", "en")).toBe("Wednesday 22:00");
  });
});

describe("formatFriday", () => {
  it("writes the date the local way", () => {
    expect(formatFriday("2026-12-18", "he")).toBe("18.12");
    expect(formatFriday("2026-12-18", "en")).toBe("18 Dec");
  });
});

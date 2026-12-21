import { describe, expect, it } from "vitest";
import { formatDeadline, formatFriday, formatPrice } from "./format";

describe("formatPrice", () => {
  it("shows whole shekels without decimals", () => {
    expect(formatPrice(4500)).toBe("₪45");
    expect(formatPrice(0)).toBe("₪0");
  });
  it("shows agorot with two decimals", () => {
    expect(formatPrice(4550)).toBe("₪45.50");
    expect(formatPrice(4505)).toBe("₪45.05");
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

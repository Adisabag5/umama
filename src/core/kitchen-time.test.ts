import { describe, expect, it } from "vitest";
import {
  addDays,
  isFriday,
  isoToIsraelLocal,
  israelLocalToIso,
  israelToday,
  nextFriday,
  suggestFriday,
} from "./kitchen-time";

describe("israelLocalToIso / isoToIsraelLocal", () => {
  it("reads a datetime-local value as Israel time (winter, UTC+2)", () => {
    expect(israelLocalToIso("2026-12-16T22:00")).toBe("2026-12-16T20:00:00.000Z");
  });
  it("follows summer time (UTC+3)", () => {
    expect(israelLocalToIso("2026-07-15T22:00")).toBe("2026-07-15T19:00:00.000Z");
  });
  it("rejects anything else", () => {
    expect(israelLocalToIso("")).toBeNull();
    expect(israelLocalToIso("2026-12-16 22:00")).toBeNull();
    expect(israelLocalToIso("tomorrow")).toBeNull();
  });
  it("goes back to the same field value", () => {
    expect(isoToIsraelLocal("2026-12-16T20:00:00.000Z")).toBe("2026-12-16T22:00");
    expect(isoToIsraelLocal(israelLocalToIso("2026-07-15T08:30")!)).toBe("2026-07-15T08:30");
  });
});

describe("israelToday", () => {
  it("is the date in Israel, not in UTC", () => {
    // 23:30 UTC on Dec 17 is already Dec 18 in Israel.
    expect(israelToday(new Date("2026-12-17T23:30:00Z"))).toBe("2026-12-18");
    expect(israelToday(new Date("2026-12-17T12:00:00Z"))).toBe("2026-12-17");
  });
});

describe("Fridays", () => {
  it("nextFriday is the Friday on or after a date", () => {
    expect(nextFriday("2026-12-16")).toBe("2026-12-18"); // Wednesday
    expect(nextFriday("2026-12-18")).toBe("2026-12-18"); // Friday itself
    expect(nextFriday("2026-12-19")).toBe("2026-12-25"); // Saturday
  });
  it("addDays crosses months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-12-18", -2)).toBe("2026-12-16");
  });
  it("suggestFriday skips Fridays that already have a menu", () => {
    const taken = new Set(["2026-12-18", "2026-12-25"]);
    expect(suggestFriday("2026-12-16", taken)).toBe("2027-01-01");
    expect(suggestFriday("2026-12-16", new Set())).toBe("2026-12-18");
  });
  it("isFriday checks the format and the weekday", () => {
    expect(isFriday("2026-12-18")).toBe(true);
    expect(isFriday("2026-12-17")).toBe(false);
    expect(isFriday("18.12.2026")).toBe(false);
    expect(isFriday("")).toBe(false);
  });
});

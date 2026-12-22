import { describe, expect, it } from "vitest";
import {
  addDays,
  isCalendarDate,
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

// U-07. Israel moves its clocks on Friday 26 March 2027 (02:00 → 03:00) and
// Sunday 31 October 2027 (02:00 → 01:00).
describe("Israel time around the clock changes (U-07)", () => {
  it("converts the night before the spring change at winter time", () => {
    expect(israelLocalToIso("2027-03-26T00:30")).toBe("2027-03-25T22:30:00.000Z");
    expect(israelLocalToIso("2027-03-26T01:30")).toBe("2027-03-25T23:30:00.000Z");
  });

  it("rejects a time that doesn't exist (02:00–02:59 on the spring day)", () => {
    expect(israelLocalToIso("2027-03-26T02:00")).toBeNull();
    expect(israelLocalToIso("2027-03-26T02:30")).toBeNull();
  });

  it("converts after the spring change at summer time", () => {
    expect(israelLocalToIso("2027-03-26T03:00")).toBe("2027-03-26T00:00:00.000Z");
  });

  it("reads a repeated autumn time as its first occurrence (summer time)", () => {
    // 01:00–01:59 happens twice on 31 Oct 2027. Policy: the earlier one, so a
    // deadline set then never moves later than Adi meant.
    expect(israelLocalToIso("2027-10-31T01:30")).toBe("2027-10-30T22:30:00.000Z");
    expect(israelLocalToIso("2027-10-31T00:30")).toBe("2027-10-30T21:30:00.000Z");
    expect(israelLocalToIso("2027-10-31T02:00")).toBe("2027-10-31T00:00:00.000Z");
  });

  it("goes back to the same field value for every existing time on both days", () => {
    for (const day of ["2027-03-26", "2027-10-31", "2027-03-25", "2027-11-01"]) {
      for (let minutes = 0; minutes < 24 * 60; minutes += 15) {
        const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
        const mm = String(minutes % 60).padStart(2, "0");
        const local = `${day}T${hh}:${mm}`;
        const iso = israelLocalToIso(local);
        if (iso === null) {
          expect(local >= "2027-03-26T02:00" && local < "2027-03-26T03:00").toBe(true);
          continue;
        }
        expect(isoToIsraelLocal(iso)).toBe(local);
      }
    }
  });

  it("handles midnight and rejects 24:00 and minute 60", () => {
    expect(israelLocalToIso("2027-01-01T00:00")).toBe("2026-12-31T22:00:00.000Z");
    expect(israelLocalToIso("2026-12-31T24:00")).toBeNull();
    expect(israelLocalToIso("2026-12-31T23:60")).toBeNull();
  });

  it("rejects dates that aren't in the calendar instead of rolling them over", () => {
    expect(israelLocalToIso("2027-02-30T10:00")).toBeNull();
    expect(israelLocalToIso("2027-02-29T10:00")).toBeNull();
    expect(israelLocalToIso("2027-04-31T10:00")).toBeNull();
    expect(israelLocalToIso("2027-13-01T10:00")).toBeNull();
    expect(israelLocalToIso("2028-02-29T10:00")).toBe("2028-02-29T08:00:00.000Z"); // leap year
  });
});

describe("calendar dates (U-07)", () => {
  it("knows real dates and leap years", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(isCalendarDate("2027-02-29")).toBe(false);
    expect(isCalendarDate("2100-02-29")).toBe(false); // not a leap year
    expect(isCalendarDate("2000-02-29")).toBe(true);
    expect(isCalendarDate("2027-04-31")).toBe(false);
    expect(isCalendarDate("2027-00-10")).toBe(false);
    expect(isCalendarDate("2027-1-10")).toBe(false);
  });

  it("isFriday never accepts a date that only rolls over onto a Friday", () => {
    // 31 Sep 2027 would roll over to Friday 1 Oct 2027.
    expect(isFriday("2027-09-31")).toBe(false);
    expect(isFriday("2027-10-01")).toBe(true);
  });
});

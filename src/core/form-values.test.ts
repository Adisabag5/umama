import { describe, expect, it } from "vitest";
import { agorotToShekels, positiveInt, shekelsToAgorot } from "./form-values";

describe("shekelsToAgorot", () => {
  it("turns shekels into whole agorot", () => {
    expect(shekelsToAgorot("45")).toBe(4500);
    expect(shekelsToAgorot("45.5")).toBe(4550);
    expect(shekelsToAgorot("45.05")).toBe(4505);
    expect(shekelsToAgorot("0.1")).toBe(10);
    expect(shekelsToAgorot("19.99")).toBe(1999); // no floating-point drift
  });
  it("is null when empty", () => {
    expect(shekelsToAgorot("")).toBeNull();
  });
  it.each(["-5", "45.555", "abc", "1e3", "123456", "45,5", " 45"])("is NaN for %j", (v) => {
    expect(shekelsToAgorot(v)).toBeNaN();
  });
});

describe("agorotToShekels", () => {
  it("is the form value for a price", () => {
    expect(agorotToShekels(4550)).toBe("45.5");
    expect(agorotToShekels(4500)).toBe("45");
    expect(agorotToShekels(null)).toBe("");
  });
});

describe("positiveInt", () => {
  it("accepts whole numbers from 1", () => {
    expect(positiveInt("1")).toBe(1);
    expect(positiveInt("12")).toBe(12);
  });
  it("is null when empty", () => {
    expect(positiveInt("")).toBeNull();
  });
  it.each(["0", "-1", "1.5", "abc", "12345"])("is NaN for %j", (v) => {
    expect(positiveInt(v)).toBeNaN();
  });
});

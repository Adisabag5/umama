import { afterEach, describe, expect, it, vi } from "vitest";
import { errorCode, logFailure } from "./log";

const logged = () => (console.error as unknown as { mock: { calls: unknown[][] } }).mock.calls;

afterEach(() => vi.restoreAllMocks());

describe("logFailure (CA-14)", () => {
  it("logs only the operation and the error code", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    logFailure("saveDish", { code: "23505", message: "duplicate key", details: "x" });
    expect(logged()).toEqual([['{"level":"error","operation":"saveDish","code":"23505"}']]);
  });

  it("never logs a provider message, even one quoting personal data", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const secrets = ["+972501234567", "Dana Cohen", "no nuts please", "eyJhbGciOi", "sb_secret_x"];
    logFailure("placeOrder", {
      message: `new row violates check: phone ${secrets[0]}, name ${secrets[1]}`,
      details: secrets[2],
      hint: secrets[3],
      code: secrets[4],
    });
    logFailure("placeOrder", new Error(`${secrets.join(" ")}`));
    const text = JSON.stringify(logged());
    for (const s of secrets) expect(text).not.toContain(s);
    expect(logged().map(([line]) => JSON.parse(String(line)) as unknown)).toEqual([
      { level: "error", operation: "placeOrder", code: "unknown" },
      { level: "error", operation: "placeOrder", code: "unknown" },
    ]);
  });

  it("takes an explicit code, but only one shaped like a code", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    logFailure("placeOrder", undefined, "unreachable");
    logFailure("placeOrder", undefined, "Dana +972501234567");
    expect(logged()).toEqual([
      ['{"level":"error","operation":"placeOrder","code":"unreachable"}'],
      ['{"level":"error","operation":"placeOrder","code":"unknown"}'],
    ]);
  });

  it("reads Postgres, PostgREST and HTTP codes", () => {
    expect(errorCode({ code: "PGRST116" })).toBe("PGRST116");
    expect(errorCode({ code: "P0001" })).toBe("P0001");
    expect(errorCode({ statusCode: "404" })).toBe("404");
    expect(errorCode({ status: 500 })).toBe("500");
    expect(errorCode("boom")).toBe("unknown");
    expect(errorCode(null)).toBe("unknown");
  });
});

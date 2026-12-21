import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Tests never talk to real services (TE-2): any request fails loudly.
vi.stubGlobal("fetch", () => Promise.reject(new Error("Network access is blocked in tests.")));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

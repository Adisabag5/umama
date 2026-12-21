import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The build keeps server code out of the browser only if every server/ file
// says so (ST-6, §3 table). This checks they all do.
const SRC = path.join(import.meta.dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(path.join(SRC, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => path.join(dir, f));
}

describe("folder markers", () => {
  it.each(sourceFiles("server"))('%s starts with import "server-only"', (file) => {
    expect(readFileSync(path.join(SRC, file), "utf8")).toMatch(/^import "server-only";/);
  });

  it.each(sourceFiles("browser"))('%s starts with import "client-only"', (file) => {
    expect(readFileSync(path.join(SRC, file), "utf8")).toMatch(/^import "client-only";/);
  });
});

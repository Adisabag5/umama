import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

// The import rules really fail (U-16). Each case lints a short text as if it
// were a real file of the project (the path decides which rules apply).
const root = path.resolve(import.meta.dirname, "../..");
const eslint = new ESLint({ cwd: root });

async function rulesBroken(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: path.join(root, file) });
  return (result?.messages ?? []).map((m) => m.ruleId ?? m.message);
}

describe("import rules (U-16)", { timeout: 120_000 }, () => {
  it.each([
    [
      "core/ reading files",
      "src/core/format.ts",
      'import { readFileSync } from "node:fs";\nexport const x = readFileSync;\n',
      "no-restricted-imports",
    ],
    [
      "core/ with a bare Node module",
      "src/core/format.ts",
      'import fs from "fs";\nexport const x = fs;\n',
      "no-restricted-imports",
    ],
    [
      "core/ importing React",
      "src/core/format.ts",
      'import { useState } from "react";\nexport const x = useState;\n',
      "no-restricted-imports",
    ],
    [
      "core/ reading process.env",
      "src/core/format.ts",
      "export const x = process.env.X;\n",
      "no-restricted-globals",
    ],
    [
      "climbing with ../",
      "src/core/schemas/fields.ts",
      'export { formatPrice } from "../format";\n',
      "no-restricted-imports",
    ],
    [
      "a feature importing another feature",
      "src/features/menu/components/order-sheet/sheet.tsx",
      'export { LoginForm } from "@/features/admin-auth/login-form";\n',
      "boundaries/dependencies",
    ],
    [
      "a client feature importing server/",
      "src/features/menu/components/order-sheet/sheet.tsx",
      'export { logFailure } from "@/server/log";\n',
      "boundaries/dependencies",
    ],
    [
      "core/ importing server/",
      "src/core/format.ts",
      'export { logFailure } from "@/server/log";\n',
      "boundaries/dependencies",
    ],
    [
      "Supabase outside its folders",
      "src/server/log.ts",
      'export { createClient } from "@supabase/supabase-js";\n',
      "no-restricted-imports",
    ],
    [
      "production code importing testing/",
      "src/server/log.ts",
      'export { fakeDb } from "@/testing/fake-db";\n',
      "boundaries/dependencies",
    ],
  ])("fails: %s", async (_label, file, code, rule) => {
    expect(await rulesBroken(file, code)).toContain(rule);
  });

  it("fails: an import cycle", async () => {
    // Two real files that import each other (linting text alone can't show a
    // cycle: the rule reads the other files from disk). Removed afterwards.
    const dir = path.join(root, "src/core");
    const a = path.join(dir, `zz-cycle-${process.pid}-a.ts`);
    const b = path.join(dir, `zz-cycle-${process.pid}-b.ts`);
    const name = (f: string) => `@/core/${path.basename(f, ".ts")}`;
    try {
      writeFileSync(a, `import { b } from "${name(b)}";\nexport const a = () => b;\n`);
      writeFileSync(b, `import { a } from "${name(a)}";\nexport const b = () => a;\n`);
      const [result] = await eslint.lintFiles([a]);
      expect(result?.messages.map((m) => m.ruleId)).toContain("import/no-cycle");
    } finally {
      rmSync(a, { force: true });
      rmSync(b, { force: true });
    }
  });

  it("passes: allowed imports", async () => {
    expect(
      await rulesBroken(
        "src/core/schemas/fields.ts",
        'export { formatPrice } from "@/core/format";\n',
      ),
    ).toEqual([]);
  });
});

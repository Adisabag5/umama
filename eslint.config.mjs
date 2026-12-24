import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import boundaries from "eslint-plugin-boundaries";
import jsxA11y from "eslint-plugin-jsx-a11y";
import tseslint from "typescript-eslint";
import { featureRules } from "./eslint.features.mjs";

// Rules only: eslint-config-next already registers the typescript-eslint,
// react-hooks and jsx-a11y plugins, and a plugin can't be registered twice.
const rulesOf = (configs) => Object.assign({}, ...configs.map((c) => c.rules ?? {}));

// The folders of the standard (react-next.md §3) and who may import whom.
const ELEMENTS = [
  { type: "app", pattern: "src/app", partialMatch: false },
  { type: "feature", pattern: "src/features/*", partialMatch: false, capture: ["feature"] },
  { type: "components", pattern: "src/components", partialMatch: false },
  { type: "server", pattern: "src/server", partialMatch: false },
  { type: "browser", pattern: "src/browser", partialMatch: false },
  { type: "core", pattern: "src/core", partialMatch: false },
  { type: "i18n", pattern: "src/i18n", partialMatch: false },
  { type: "styles", pattern: "src/styles", partialMatch: false },
  { type: "testing", pattern: "src/testing", partialMatch: false },
];
const to = (...types) => ({ to: { element: { type: types } } });
// Every source extension, so no file slips past a rule by its extension (U-16).
const SRC = "src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}";
const TESTS = "src/**/*.test.{ts,tsx,mts,cts,js,jsx,mjs,cjs}";
// Node's own modules: core/ does no I/O (U-16).
const NODE_BUILTINS = [
  "node:*",
  "fs",
  "fs/*",
  "path",
  "os",
  "child_process",
  "http",
  "https",
  "net",
  "dns",
  "crypto",
  "stream",
  "worker_threads",
  "process",
];
// "../x" climbs into another folder: write "@/…" instead. Every block that
// sets no-restricted-imports repeats it, because a later block's patterns
// replace an earlier block's.
const RELATIVE_PARENT = {
  group: ["../*", "../**"],
  message: 'Across folders import with "@/…"; "./" only within a folder (U-16).',
};
const PROCESS_ENV = {
  object: "process",
  property: "env",
  message: "Only server/env.ts reads process.env (DA-4).",
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,

  // Typed linting (TypeScript files only).
  {
    files: ["**/*.{ts,tsx,mts}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      ...rulesOf(tseslint.configs.recommendedTypeChecked),
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },

  // Accessibility: the full recommended set, not only Next's few rules.
  { files: ["**/*.{jsx,tsx}"], rules: jsxA11y.flatConfigs.recommended.rules },

  // Imports across folders use "@/…"; "./" only within a folder (U-16). No
  // import cycles.
  {
    files: [SRC],
    rules: {
      "import/no-cycle": "error",
      "no-restricted-imports": ["error", { patterns: [RELATIVE_PARENT] }],
    },
  },

  // Import boundaries (§3 table, ST-1 … ST-4).
  {
    files: [SRC],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": ELEMENTS,
      "boundaries/files": [
        { pattern: "src/features/*/actions.ts", category: "server-actions" },
        { pattern: "src/{proxy,instrumentation}.ts", category: "entry" },
        { pattern: "**/*.test.{ts,tsx,mts,cts,js,jsx,mjs,cjs}", category: "test" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: to(
                "app",
                "feature",
                "components",
                "server",
                "browser",
                "core",
                "i18n",
                "styles",
              ),
            },
            { from: { file: { categories: "entry" } }, allow: to("server", "core") },
            // Features never import each other, and server/ only from their
            // Server Action files.
            {
              from: { element: { type: "feature" } },
              allow: to("components", "core", "i18n", "browser"),
            },
            {
              from: { element: { type: "feature" }, file: { categories: "server-actions" } },
              allow: to("components", "core", "i18n", "browser", "server"),
            },
            { from: { element: { type: "components" } }, allow: to("components", "core", "i18n") },
            { from: { element: { type: "server" } }, allow: to("server", "core") },
            { from: { element: { type: "browser" } }, allow: to("browser", "core") },
            { from: { element: { type: "core" } }, allow: to("core") },
            { from: { element: { type: "i18n" } }, allow: to("i18n", "core") },
            { from: { element: { type: "styles" } }, allow: to("styles", "core") },
            // Tests and test helpers may import anything; production code
            // never imports testing/ (no policy allows it).
            { from: { element: { type: "testing" } }, allow: { to: { element: { type: "*" } } } },
            { from: { file: { categories: "test" } }, allow: { to: { element: { type: "*" } } } },
          ],
        },
      ],
      // A file in src/ that belongs to no folder of the standard.
      "boundaries/no-unknown-files": "error",
    },
  },

  // Each outside system is imported by one folder (ST-2).
  {
    files: [SRC],
    ignores: ["src/server/supabase/**", "src/browser/supabase/**", TESTS, "src/testing/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            RELATIVE_PARENT,
            {
              group: ["@supabase/*"],
              message: "Supabase is used only in server/supabase and browser/supabase (ST-2).",
            },
          ],
        },
      ],
    },
  },
  // core/ is pure TypeScript: no React, Next, I/O or browser globals.
  {
    files: ["src/core/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
    ignores: [TESTS],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            RELATIVE_PARENT,
            {
              group: [
                "react",
                "react-dom",
                "next",
                "next/*",
                "@supabase/*",
                "server-only",
                "client-only",
              ],
              message: "core/ is pure TypeScript: no React, Next or I/O.",
            },
            { group: NODE_BUILTINS, message: "core/ does no I/O: no Node modules (U-16)." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        "window",
        "document",
        "fetch",
        "localStorage",
        "process",
        "require",
      ],
    },
  },
  {
    files: [SRC],
    ignores: ["src/server/env.ts"],
    rules: { "no-restricted-properties": ["error", PROCESS_ENV] },
  },

  // The inside of a feature: main file, private parts, forms and actions.
  ...featureRules,

  // Formatting is Prettier's job.
  prettier,

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

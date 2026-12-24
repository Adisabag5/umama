import NOT_CONVERTED from "./src/testing/features-not-converted.json" with { type: "json" };

// The inside of a feature (code guide, practices 3 and 7). Approved by Adi 2026-12-24.
// src/testing/feature-rules.test.ts proves each rule fails; feature-folders.test.ts
// checks what lint can't: that files are in the right place.

// Features built before these rules (src/testing/features-not-converted.json).
// The list only gets shorter: convert the feature, then remove its name.
const TESTS = ["**/*.test.{ts,tsx}"];
const old = NOT_CONVERTED.join("|");

const MAIN_FILE_ONLY = {
  regex: `^@/features/(?!(?:${old || "-"})/)([^/]+)/(?!\\1-(?:page|layout)$)`,
  message: "app/ opens a feature only through its <feature>-page (or <feature>-layout).",
};
const PRIVATE_PART = {
  regex: "^(?:\\./|@/features/[^/]+/)(?:.*/)?(?:components|forms)/([^/]+)/(?!\\1$)",
  message: "A private part of that folder: import the folder's main component instead.",
};
const ACTION_OUTSIDE_HOOK = {
  regex: "(?:^\\.|/)/?actions(?:\\.[jt]s)?$",
  allowTypeImports: true,
  message:
    "Only hooks (use-*.ts) call server actions; a component shows and reports, a util only helps.",
};
const LOADED_ACTION = {
  selector: "ImportExpression[source.value=/(^\\.|\\/)\\/?actions(\\.[jt]s)?$/]",
  message: ACTION_OUTSIDE_HOOK.message,
};
const HOOKS = ["src/features/*/{hooks,forms}/**/use-*.ts"];
const STATE_IN_FORM = {
  group: ["react"],
  importNames: ["useState", "useReducer", "useActionState", "useOptimistic", "useTransition"],
  message: "A form component holds no state: put it in the form's hook.",
};

// The typescript-eslint version of the rule, so these patterns don't replace
// the no-restricted-imports blocks in eslint.config.mjs.
const forbid = (...patterns) => ({
  "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
});
const ignores = [...TESTS, ...NOT_CONVERTED.map((name) => `src/features/${name}/**`)];

// Order matters: a later block replaces the patterns of an earlier one.
export const featureRules = [
  // The temporary files of feature-rules.test.ts, which lints them itself.
  { ignores: ["src/{features,app}/zz-rules-*/**"] },
  { files: ["src/app/**/*.{ts,tsx}"], ignores: TESTS, rules: forbid(MAIN_FILE_ONLY) },
  { files: ["src/features/**/*.{ts,tsx}"], ignores, rules: forbid(PRIVATE_PART) },
  {
    files: ["src/features/**/*.{ts,tsx}"],
    ignores: [...ignores, ...HOOKS],
    rules: {
      ...forbid(PRIVATE_PART, ACTION_OUTSIDE_HOOK),
      "no-restricted-syntax": ["error", LOADED_ACTION],
    },
  },
  {
    files: ["src/features/*/forms/**/*.tsx"],
    ignores,
    rules: forbid(PRIVATE_PART, ACTION_OUTSIDE_HOOK, STATE_IN_FORM),
  },
];

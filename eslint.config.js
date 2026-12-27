import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y-x";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "server", "public", "docs", "content", "extension/dist", "**/*.gen.ts"]),
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  {
    // The app: type-aware rules, React and accessibility.
    files: ["src/**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      jsxA11y.configs.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      // React Router 7 types navigate() as void or a promise; nothing here waits for it.
      "@typescript-eslint/no-floating-promises": [
        "error",
        { allowForKnownSafeCalls: [{ from: "package", name: "NavigateFunction", package: "react-router" }] },
      ],
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false, properties: false } },
      ],
      // `const { since: _since, ...rest }` is how a field is left out.
      "@typescript-eslint/no-unused-vars": ["error", { varsIgnorePattern: "^_", argsIgnorePattern: "^_" }],
      // Our own controls, which a label may hold.
      "jsx-a11y-x/label-has-associated-control": [
        "error",
        { controlComponents: ["Input", "Textarea", "Checkbox", "NativeSelect"], assert: "either", depth: 4 },
      ],
      // Focus is moved only to a box the student just opened.
      "jsx-a11y-x/no-autofocus": ["error", { ignoreNonDOM: true }],
      "react-hooks/exhaustive-deps": "error",
      // Rules for the React Compiler, which this site does not use. They ask for working code to be rewritten: a ref that
      // keeps the latest handler, a clock read while drawing, a state set when the page changes.
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
  {
    files: ["src/**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/require-await": "off",
    },
  },
  {
    // Outside tsconfig's "include": rules that need no type information.
    files: [
      "functions/**/*.ts",
      "extension/**/*.{ts,mjs}",
      "scripts/**/*.{ts,mjs}",
      "pwa/**/*.{ts,js}",
      "*.config.{ts,js}",
    ],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.browser, ...globals.node, ...globals.serviceworker, chrome: "readonly" } },
  },
  prettier, // last: formatting is Prettier's alone
]);

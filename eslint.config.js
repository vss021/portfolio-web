// @ts-check
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Architecture: features are isolated. A feature uses another feature only
 * through its index (`@/features/<name>`); everything shared lives in
 * `@/shared`. See docs/architecture.md.
 */
export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      "simple-import-sort": simpleImportSort,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      eqeqeq: ["error", "always"],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*/**"],
              message: "Use another feature only through its index: `@/features/<name>`.",
            },
            { group: ["../../**"], message: "Use `@/…` instead of climbing directories." },
          ],
        },
      ],
    },
  },
  {
    // The app shell composes features and may reach their pages directly.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    // shadcn/ui primitives follow upstream conventions.
    files: ["src/shared/ui/**/*.tsx"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  // Plain JS config files (eslint, postcss, tailwind) run in Node and are not type-checked.
  { files: ["**/*.js"], ...tseslint.configs.disableTypeChecked, languageOptions: { globals: globals.node } },
  prettier,
);

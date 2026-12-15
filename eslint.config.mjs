import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Installed agent skills, not app code.
    ".agents/**",
    // Built by `npx astryx theme build`; regenerate, never edit.
    "src/themes/**/*.d.ts",
    "src/themes/**/*.js",
  ]),
  {
    // Astryx theme descriptors are read as a bare default export.
    files: ["src/themes/**/*.doc.mjs"],
    rules: { "import/no-anonymous-default-export": "off" },
  },
  {
    // Plain Node scripts are CommonJS.
    files: ["scripts/**/*.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // Tests build partial fixtures and mocks.
    files: ["**/*.test.ts", "**/*.test.tsx"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
]);

export default eslintConfig;

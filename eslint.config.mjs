import { dirname } from "path";
import { fileURLToPath } from "url";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    ignores: [".next/**", "node_modules/**", "public/**", "out/**"],
  },
  ...nextVitals,
  ...nextTs,
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      // Pre-existing patterns across wizards/modals; warn while lint stays usable.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "prefer-rest-params": "off",
      "@next/next/no-img-element": "warn",
      "@next/next/next-script-for-ga": "warn",
      "@next/next/no-page-custom-font": "warn",
    },
  },
];

export default config;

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
    // Lane-Arbeitskopien und ausgelieferte Build-Kopien unter .qoder-*/ sind
    // maschinell erzeugt, kein Quellcode; sie verdoppeln oder erfinden jeden
    // Befund dieses Baums (vor dem Fix: 3049 Errors statt 6 in der echten Quelle).
    ".qoder-*/**",
    // Sonden-Ablagen: Screenshots, Manifeste, weggeworfene Einmal-Skripte.
    ".qa-browser/artifacts/**",
  ]),
]);

export default eslintConfig;

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        ".next/**",
        ".next-e2e/**",
        "out/**",
        "build/**",
        "coverage/**",
        "next-env.d.ts",
    ]),
    {
        files: ["cypress/**/*.{ts,tsx}"],
        rules: {
            "@typescript-eslint/no-unused-expressions": "off",
        },
    },

    eslintConfigPrettier,
]);

export default eslintConfig;

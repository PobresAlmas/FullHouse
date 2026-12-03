import { defineConfig } from "cypress";
import { resolve } from "node:path";

export default defineConfig({
    video: true,
    screenshotOnRunFailure: true,
    defaultCommandTimeout: 8000,
    pageLoadTimeout: 60000,
    retries: 0,
    e2e: {
        baseUrl: process.env.CYPRESS_BASE_URL ?? "http://localhost:3001",
        specPattern: "cypress/e2e/**/*.cy.ts",
        supportFile: "cypress/support/e2e.ts",
        testIsolation: true,
        setupNodeEvents(_on, config) {
            const memberPassword = config.env.E2E_MEMBER_PASSWORD;
            if (
                typeof memberPassword !== "string" ||
                !memberPassword ||
                /substitua|replace[-_ ]?me/i.test(memberPassword)
            ) {
                try {
                    process.loadEnvFile(resolve(process.cwd(), "../backend/.env"));
                } catch (error: unknown) {
                    const missingEnvFile =
                        typeof error === "object" &&
                        error !== null &&
                        "code" in error &&
                        error.code === "ENOENT";
                    if (!missingEnvFile) throw error;
                }
            }
            if (
                typeof config.env.E2E_MEMBER_PASSWORD !== "string" ||
                !config.env.E2E_MEMBER_PASSWORD ||
                /substitua|replace[-_ ]?me/i.test(config.env.E2E_MEMBER_PASSWORD)
            ) {
                config.env.E2E_MEMBER_PASSWORD = process.env.HOME_TEST_MEMBER_PASSWORD;
            }
            config.env.E2E_MEMBER_EMAIL ??=
                process.env.HOME_TEST_MEMBER_EMAIL ?? "morador.teste@example.com";
            return config;
        },
    },
});

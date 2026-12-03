/* global process, console */

import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const backendDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const configPath = resolve(backendDir, "..", "web", "cypress.env.json");
try {
    process.loadEnvFile(resolve(backendDir, ".env"));
} catch (error) {
    if (error.code !== "ENOENT") throw error;
}
const databaseUrl =
    "postgresql://fullhouse_e2e:fullhouse_e2e_local_only@127.0.0.1:5434/fullhouse_e2e?schema=public";

if (process.env.NODE_ENV === "production") {
    throw new Error("A carga E2E não pode ser executada em produção.");
}

const cypressConfig = JSON.parse(await readFile(configPath, "utf8"));
const ownerEmail = cypressConfig.E2E_EMAIL;
const ownerPassword = cypressConfig.E2E_PASSWORD;
const configuredMemberPassword = cypressConfig.E2E_MEMBER_PASSWORD;
const memberPassword =
    typeof configuredMemberPassword === "string" &&
    !/substitua|replace[-_ ]?me/i.test(configuredMemberPassword)
        ? configuredMemberPassword
        : process.env.HOME_TEST_MEMBER_PASSWORD;
const memberEmail =
    cypressConfig.E2E_MEMBER_EMAIL ||
    process.env.HOME_TEST_MEMBER_EMAIL ||
    "morador.teste@example.com";
if (typeof ownerEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
    throw new Error("Configure E2E_EMAIL com um endereço de e-mail válido.");
}
if (typeof memberEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(memberEmail)) {
    throw new Error("Configure E2E_MEMBER_EMAIL com um endereço de e-mail válido.");
}
if (ownerEmail.toLowerCase() === memberEmail.toLowerCase()) {
    throw new Error("As contas E2E de líder e morador devem usar e-mails diferentes.");
}
if (typeof ownerPassword !== "string" || ownerPassword.length < 8) {
    throw new Error("Configure E2E_PASSWORD com pelo menos oito caracteres em cypress.env.json.");
}
if (typeof memberPassword !== "string" || memberPassword.length < 8) {
    throw new Error(
        "Configure E2E_MEMBER_PASSWORD com pelo menos oito caracteres em cypress.env.json."
    );
}

process.env.NODE_ENV = "development";
process.env.DATABASE_URL = databaseUrl;
process.env.E2E_TEST_DATABASE = "1";
process.env.SEED_TEST_DATA = "1";
process.env.DEMO_USER_PASSWORD = ownerPassword;
process.env.DEMO_USER_EMAIL = ownerEmail;
process.env.HOME_TEST_MEMBER_PASSWORD = memberPassword;
process.env.HOME_TEST_OWNER_EMAIL = ownerEmail;
process.env.HOME_TEST_MEMBER_EMAIL = memberEmail;

await import("./seed-test-data.mjs");
console.log("Carga E2E concluída no banco isolado.");

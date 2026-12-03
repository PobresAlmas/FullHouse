import { URL } from "node:url";

/* global process */

export function assertLocalSeedDatabase(databaseUrl) {
    let url;
    try {
        url = new URL(databaseUrl);
    } catch {
        throw new Error("DATABASE_URL não é uma URL válida.");
    }

    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(hostname);
    const isDevelopmentDatabase = isLocalHost && url.port === "5433";
    const isExplicitE2eDatabase =
        process.env.E2E_TEST_DATABASE === "1" &&
        isLocalHost &&
        url.port === "5434" &&
        url.pathname === "/fullhouse_e2e";

    if (!isDevelopmentDatabase && !isExplicitE2eDatabase) {
        throw new Error(
            "A carga de demonstração só pode ser executada no PostgreSQL local de desenvolvimento (porta 5433) ou, com E2E_TEST_DATABASE=1, no banco fullhouse_e2e em localhost:5434."
        );
    }
}

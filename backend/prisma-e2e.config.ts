import { defineConfig } from "prisma/config";

const databaseUrl =
    "postgresql://fullhouse_e2e:fullhouse_e2e_local_only@127.0.0.1:5434/fullhouse_e2e?schema=public";

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: { path: "prisma/migrations" },
    datasource: { url: databaseUrl },
});

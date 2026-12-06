import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";

type QueryResult = { rows: Array<Record<string, unknown>> };
type PgClient = {
    connect(): Promise<void>;
    end(): Promise<void>;
    query(query: string, values?: unknown[]): Promise<QueryResult>;
};

const require = createRequire(import.meta.url);
const { Client } = require("pg") as {
    Client: new (options: { connectionString: string }) => PgClient;
};
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const migrationSql = await readFile(
    new URL("../../prisma/migrations/20261206120000_add_user_text_size/migration.sql", import.meta.url),
    "utf8"
);

describe.skipIf(!testDatabaseUrl)("user text-size migration", () => {
    let client: PgClient;
    let schemaName: string;

    beforeEach(async () => {
        client = new Client({ connectionString: testDatabaseUrl! });
        await client.connect();
        schemaName = `user_text_size_${randomUUID().replaceAll("-", "")}`;
        await client.query(`CREATE SCHEMA "${schemaName}"`);
        await client.query("SELECT set_config('search_path', $1, false)", [`"${schemaName}"`]);
        await client.query("CREATE TABLE usuario (id uuid PRIMARY KEY)");
        await client.query("INSERT INTO usuario (id) VALUES ('00000000-0000-4000-8000-000000000001')");
    });

    afterEach(async () => {
        if (!client) return;
        await client.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`).catch(() => undefined);
        await client.end();
    });

    it("defaults existing users to DEFAULT and constrains the preference values", async () => {
        await client.query(migrationSql);
        const rows = await client.query("SELECT tamanho_texto FROM usuario");
        expect(rows.rows).toEqual([{ tamanho_texto: "DEFAULT" }]);

        await client.query(
            "INSERT INTO usuario (id, tamanho_texto) VALUES ('00000000-0000-4000-8000-000000000002', 'EXTRA_LARGE')"
        );
        await expect(
            client.query(
                "INSERT INTO usuario (id, tamanho_texto) VALUES ('00000000-0000-4000-8000-000000000003', 'INVALID')"
            )
        ).rejects.toMatchObject({ code: "22P02" });
    });
});

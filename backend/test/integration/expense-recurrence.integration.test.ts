import { randomUUID } from "node:crypto";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import { ExpenseRecurrenceRepository } from "../../src/expenses/expense-recurrence.repository.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("Expense recurrence PostgreSQL integration", () => {
    let prisma: PrismaService;
    let originalDatabaseUrl: string | undefined;
    let userIds: string[] = [];
    let residenceId: string | undefined;
    let recurrenceId: string | undefined;
    const serviceDate = "2026-03-31";

    beforeAll(async () => {
        originalDatabaseUrl = process.env.DATABASE_URL;
        process.env.DATABASE_URL = testDatabaseUrl!;
        prisma = new PrismaService();
        await prisma.$connect();
    });

    beforeEach(async () => {
        const suffix = randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase();
        const users = await Promise.all(
            ["payer-a", "payer-b"].map((name, index) =>
                prisma.usuario.create({
                    data: {
                        codigo_pessoal: `${suffix.slice(0, 5)}${index}`,
                        nome: name,
                        email: `${name}-${randomUUID()}@example.test`,
                        senha_hash: "integration-test-hash",
                    },
                })
            )
        );
        userIds = users.map((user) => user.id);
        const residence = await prisma.casa.create({
            data: { nome: `Recurrence test ${suffix}`, criada_por_usuario_id: userIds[0] },
        });
        residenceId = residence.id;
        await Promise.all(
            userIds.map((usuarioId) =>
                prisma.participacao.create({
                    data: { casa_id: residence.id, usuario_id: usuarioId },
                })
            )
        );
        const recurrence = await prisma.recorrencia_despesa.create({
            data: {
                escopo: "CASA",
                casa_id: residence.id,
                criado_por_usuario_id: userIds[0],
                descricao: "Internet mensal",
                valor_total: "100.00",
                estrategia_rateio: "IGUALITARIO",
                frequencia: "MONTHLY",
                data_inicio: new Date("2025-12-31T00:00:00.000Z"),
                proxima_data: new Date("2026-01-31T00:00:00.000Z"),
            },
        });
        recurrenceId = recurrence.id;
    });

    afterEach(async () => {
        if (recurrenceId) {
            await prisma.despesa.deleteMany({ where: { recorrencia_id: recurrenceId } });
            await prisma.recorrencia_despesa.deleteMany({ where: { id: recurrenceId } });
        }
        if (residenceId) await prisma.casa.deleteMany({ where: { id: residenceId } });
        if (userIds.length) await prisma.usuario.deleteMany({ where: { id: { in: userIds } } });
        userIds = [];
        residenceId = undefined;
        recurrenceId = undefined;
    });

    afterAll(async () => {
        if (prisma) await prisma.$disconnect();
        if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
        else process.env.DATABASE_URL = originalDatabaseUrl;
    });

    it("generates due monthly expenses with equal splits and advances the cursor idempotently", async () => {
        const repository = new ExpenseRecurrenceRepository(prisma);

        await repository.generateDueExpenseRecurrences(serviceDate);
        await repository.generateDueExpenseRecurrences(serviceDate);

        const [expenses, series] = await Promise.all([
            prisma.despesa.findMany({
                where: { recorrencia_id: recurrenceId },
                include: { rateio_despesa: true },
                orderBy: { data_ocorrencia_original: "asc" },
            }),
            prisma.recorrencia_despesa.findUniqueOrThrow({ where: { id: recurrenceId } }),
        ]);

        expect(
            expenses.map((expense) => expense.data_ocorrencia_original?.toISOString().slice(0, 10))
        ).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
        expect(expenses).toHaveLength(3);
        for (const expense of expenses) {
            expect(expense.descricao).toBe("Internet mensal");
            expect(expense.valor_total.toFixed(2)).toBe("100.00");
            expect(expense.status).toBe("ABERTA");
            expect(
                expense.rateio_despesa.map((split) => split.valor_devido.toFixed(2)).sort()
            ).toEqual(["50.00", "50.00"]);
        }
        expect(series.proxima_data.toISOString().slice(0, 10)).toBe("2026-04-30");
        expect(series.proximo_indice).toBe(4);
    });
});

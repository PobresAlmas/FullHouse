import { ExpensesRepository } from "../../../src/expenses/expenses.repository.js";

describe("ExpensesRepository Insights authorization and query", () => {
    it("accepts a resident filter only when its participation belongs to the requested home", async () => {
        const findFirst = vi.fn().mockResolvedValue({ id: "participation-id" });
        const repository = new ExpensesRepository({ participacao: { findFirst } } as never);

        await expect(
            repository.hasParticipationInHome("home-id", "participation-id")
        ).resolves.toBe(true);
        expect(findFirst).toHaveBeenCalledWith({
            where: { id: "participation-id", casa_id: "home-id" },
            select: { id: true },
        });
    });

    it("requires an active member or subgroup creator for subgroup visibility", async () => {
        const findFirst = vi.fn().mockResolvedValue({ id: "subgroup-id" });
        const repository = new ExpensesRepository({ subgrupo: { findFirst } } as never);

        await repository.hasVisibleSubgroup("home-id", "subgroup-id", "user-id");

        expect(findFirst).toHaveBeenCalledWith({
            where: {
                id: "subgroup-id",
                casa_id: "home-id",
                excluido_em: null,
                OR: [
                    {
                        membro_subgrupo: {
                            some: {
                                saiu_em: null,
                                participacao: { usuario_id: "user-id", data_saida: null },
                            },
                        },
                    },
                    { participacao: { usuario_id: "user-id", data_saida: null } },
                ],
            },
            select: { id: true },
        });
    });

    it("limits the aggregate to the requested home, visible subgroups, dates, and non-cancelled household expenses", async () => {
        const findMany = vi.fn().mockResolvedValue([]);
        const repository = new ExpensesRepository({ despesa: { findMany } } as never);

        await repository.findInsightsExpenses(
            "home-id",
            "user-id",
            "2026-11-01",
            "2026-11-30",
            "subgroup-id"
        );

        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    casa_id: "home-id",
                    escopo: "CASA",
                    status: { not: "CANCELADA" },
                    data_vencimento: {
                        gte: new Date("2026-11-01T00:00:00.000Z"),
                        lte: new Date("2026-11-30T00:00:00.000Z"),
                    },
                    subgrupo_id: "subgroup-id",
                    OR: [
                        { subgrupo_id: null },
                        {
                            subgrupo: {
                                is: {
                                    excluido_em: null,
                                    OR: [
                                        {
                                            membro_subgrupo: {
                                                some: {
                                                    saiu_em: null,
                                                    participacao: {
                                                        usuario_id: "user-id",
                                                        data_saida: null,
                                                    },
                                                },
                                            },
                                        },
                                        {
                                            participacao: {
                                                usuario_id: "user-id",
                                                data_saida: null,
                                            },
                                        },
                                    ],
                                },
                            },
                        },
                    ],
                },
                orderBy: [{ data_vencimento: "asc" }, { id: "asc" }],
            })
        );
    });
});

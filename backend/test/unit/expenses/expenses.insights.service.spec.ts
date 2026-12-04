import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Prisma } from "../../../src/generated/prisma/client.js";
import { ExpensesService } from "../../../src/expenses/expenses.service.js";
import type { ExpenseInsightsQueryDto } from "../../../src/expenses/dto/expense-insights-query.dto.js";

const HOME_ID = "home-id";
const USER_ID = "user-id";
const ALICE_ID = "alice-participation";
const BOB_ID = "bob-participation";

const decimal = (value: string) => new Prisma.Decimal(value);

const alice = {
    id: ALICE_ID,
    data_saida: null,
    usuario: { nome: "Ana Silva", apelido: "Aninha" },
};
const bob = {
    id: BOB_ID,
    data_saida: new Date("2026-11-25T00:00:00.000Z"),
    usuario: { nome: "Bruno Souza", apelido: "Beto" },
};

function allocation(id: string, member: typeof alice | typeof bob, amount: string, paid: boolean) {
    return {
        id,
        participacao_id: member.id,
        valor_devido: decimal(amount),
        pago: paid,
        participacao: member,
    };
}

function expense(options: {
    id: string;
    description: string;
    amount: string;
    dueDate: string;
    status: "ABERTA" | "QUITADA";
    payer?: typeof alice | typeof bob | null;
    allocations?: ReturnType<typeof allocation>[];
}) {
    return {
        id: options.id,
        descricao: options.description,
        valor_total: decimal(options.amount),
        data_vencimento: new Date(`${options.dueDate}T00:00:00.000Z`),
        status: options.status,
        participacao: options.payer ?? null,
        subgrupo: { id: "group-id", nome: "Casa" },
        rateio_despesa: options.allocations ?? [],
    };
}

function insightsFixture() {
    return [
        expense({
            id: "overdue-expense",
            description: "Aluguel",
            amount: "100.00",
            dueDate: "2026-11-20",
            status: "ABERTA",
            allocations: [
                allocation("overdue-alice", alice, "40.00", false),
                allocation("overdue-bob", bob, "60.00", false),
            ],
        }),
        expense({
            id: "paid-expense",
            description: "Internet",
            amount: "80.00",
            dueDate: "2026-11-27",
            status: "QUITADA",
            payer: alice,
            allocations: [
                allocation("paid-alice", alice, "40.00", true),
                allocation("pending-bob-today", bob, "40.00", false),
            ],
        }),
        expense({
            id: "unallocated-expense",
            description: "Despesa sem rateio",
            amount: "12.34",
            dueDate: "2026-11-15",
            status: "QUITADA",
        }),
        expense({
            id: "future-expense",
            description: "Água",
            amount: "20.00",
            dueDate: "2026-11-30",
            status: "QUITADA",
            payer: bob,
            allocations: [
                allocation("pending-alice-future", alice, "10.00", false),
                allocation("paid-bob-future", bob, "10.00", true),
            ],
        }),
    ];
}

function makeQuery(overrides: Partial<ExpenseInsightsQueryDto> = {}): ExpenseInsightsQueryDto {
    return {
        from: "2026-11-01",
        to: "2026-11-30",
        status: "ALL",
        ...overrides,
    };
}

describe("ExpensesService.getHomeInsights", () => {
    let repository: {
        findInsightsExpenses: ReturnType<typeof vi.fn>;
        hasParticipationInHome: ReturnType<typeof vi.fn>;
        hasVisibleSubgroup: ReturnType<typeof vi.fn>;
    };
    let residenceAccess: { requireMembership: ReturnType<typeof vi.fn> };
    let service: ExpensesService;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-27T15:00:00.000Z"));
        repository = {
            findInsightsExpenses: vi.fn().mockResolvedValue(insightsFixture()),
            hasParticipationInHome: vi.fn().mockResolvedValue(true),
            hasVisibleSubgroup: vi.fn().mockResolvedValue(true),
        };
        residenceAccess = { requireMembership: vi.fn().mockResolvedValue({ memberId: ALICE_ID }) };
        service = new ExpensesService(repository as never, residenceAccess as never, {} as never);
    });

    afterEach(() => vi.useRealTimers());

    it("aggregates current quotas, overdue amounts, whole bills and expenses without allocations", async () => {
        const result = await service.getHomeInsights(HOME_ID, USER_ID, makeQuery());

        expect(residenceAccess.requireMembership).toHaveBeenCalledWith(HOME_ID, USER_ID);
        expect(repository.findInsightsExpenses).toHaveBeenCalledWith(
            HOME_ID,
            USER_ID,
            "2026-11-01",
            "2026-11-30",
            undefined
        );
        expect(result.period).toEqual({
            from: "2026-11-01",
            to: "2026-11-30",
            timeZone: "America/Fortaleza",
            today: "2026-11-27",
        });
        expect(result.summary).toEqual({
            dueAmount: "200.00",
            paidAmount: "50.00",
            pendingAmount: "150.00",
            overdueAmount: "100.00",
            paidPercentage: 25,
            unallocatedExpenseCount: 1,
            unallocatedExpenseAmount: "12.34",
        });
        expect(result.members).toEqual([
            {
                participationId: BOB_ID,
                name: "Beto",
                active: false,
                dueAmount: "110.00",
                paidAmount: "10.00",
                pendingAmount: "100.00",
                overdueAmount: "60.00",
                paidPercentage: 9.09,
                paidCount: 1,
                pendingCount: 2,
                overdueCount: 1,
            },
            {
                participationId: ALICE_ID,
                name: "Aninha",
                active: true,
                dueAmount: "90.00",
                paidAmount: "40.00",
                pendingAmount: "50.00",
                overdueAmount: "40.00",
                paidPercentage: 44.44,
                paidCount: 1,
                pendingCount: 2,
                overdueCount: 1,
            },
        ]);
        expect(result.monthly).toEqual([
            {
                month: "2026-11",
                dueAmount: "200.00",
                paidAmount: "50.00",
                pendingAmount: "150.00",
                overdueAmount: "100.00",
            },
        ]);
        expect(result.overdueAllocations).toEqual([
            {
                id: "overdue-bob",
                expenseId: "overdue-expense",
                description: "Aluguel",
                participationId: BOB_ID,
                memberName: "Beto",
                subgroupName: "Casa",
                dueDate: "2026-11-20",
                overdueDays: 7,
                amount: "60.00",
            },
            {
                id: "overdue-alice",
                expenseId: "overdue-expense",
                description: "Aluguel",
                participationId: ALICE_ID,
                memberName: "Aninha",
                subgroupName: "Casa",
                dueDate: "2026-11-20",
                overdueDays: 7,
                amount: "40.00",
            },
        ]);
        expect(result.wholeBillsPaidByMember).toEqual([
            { participationId: ALICE_ID, name: "Aninha", amount: "80.00", count: 1 },
            { participationId: BOB_ID, name: "Beto", amount: "20.00", count: 1 },
            {
                participationId: null,
                name: "Responsável não informado",
                amount: "12.34",
                count: 1,
            },
        ]);
    });

    it("applies status and resident filters to quotas without filtering whole-house bills by quota status", async () => {
        const result = await service.getHomeInsights(
            HOME_ID,
            USER_ID,
            makeQuery({ status: "PAID", participationId: ALICE_ID })
        );

        expect(repository.hasParticipationInHome).toHaveBeenCalledWith(HOME_ID, ALICE_ID);
        expect(result.summary).toMatchObject({
            dueAmount: "40.00",
            paidAmount: "40.00",
            pendingAmount: "0.00",
            overdueAmount: "0.00",
        });
        expect(result.members).toHaveLength(1);
        expect(result.members[0]).toMatchObject({
            participationId: ALICE_ID,
            dueAmount: "40.00",
            paidAmount: "40.00",
        });
        expect(result.wholeBillsPaidByMember).toEqual([
            { participationId: ALICE_ID, name: "Aninha", amount: "80.00", count: 1 },
        ]);
    });

    it.each([
        ["PENDING", "150.00", "100.00"],
        ["OVERDUE", "100.00", "100.00"],
    ] as const)(
        "filters %s quotas while preserving the separate whole-bill summary",
        async (status, due, overdue) => {
            const result = await service.getHomeInsights(HOME_ID, USER_ID, makeQuery({ status }));

            expect(result.summary).toMatchObject({
                dueAmount: due,
                paidAmount: "0.00",
                pendingAmount: due,
                overdueAmount: overdue,
            });
            expect(result.wholeBillsPaidByMember).toHaveLength(3);
        }
    );

    it("keeps zero-value percentages null and includes empty months in the requested period", async () => {
        repository.findInsightsExpenses.mockResolvedValue([]);

        const result = await service.getHomeInsights(
            HOME_ID,
            USER_ID,
            makeQuery({ from: "2026-11-01", to: "2027-01-31" })
        );

        expect(result.summary).toMatchObject({ dueAmount: "0.00", paidPercentage: null });
        expect(result.monthly.map(({ month }) => month)).toEqual(["2026-11", "2026-12", "2027-01"]);
        expect(result.members).toEqual([]);
    });

    it("rounds decimal values to cents and keeps populated months in chronological order", async () => {
        repository.findInsightsExpenses.mockResolvedValue([
            expense({
                id: "january-expense",
                description: "Água",
                amount: "10.005",
                dueDate: "2027-01-10",
                status: "ABERTA",
                payer: bob,
                allocations: [allocation("january-alice", alice, "10.005", false)],
            }),
            expense({
                id: "december-expense",
                description: "Internet",
                amount: "3.010",
                dueDate: "2026-12-10",
                status: "QUITADA",
                payer: alice,
                allocations: [
                    allocation("december-alice", alice, "2.005", true),
                    allocation("december-bob", bob, "1.005", false),
                ],
            }),
        ]);

        const result = await service.getHomeInsights(
            HOME_ID,
            USER_ID,
            makeQuery({ from: "2026-12-01", to: "2027-01-31" })
        );

        expect(result.summary).toEqual({
            dueAmount: "13.03",
            paidAmount: "2.01",
            pendingAmount: "11.02",
            overdueAmount: "0.00",
            paidPercentage: 15.43,
            unallocatedExpenseCount: 0,
            unallocatedExpenseAmount: "0.00",
        });
        expect(result.monthly).toEqual([
            {
                month: "2026-12",
                dueAmount: "3.02",
                paidAmount: "2.01",
                pendingAmount: "1.01",
                overdueAmount: "0.00",
            },
            {
                month: "2027-01",
                dueAmount: "10.01",
                paidAmount: "0.00",
                pendingAmount: "10.01",
                overdueAmount: "0.00",
            },
        ]);
        expect(result.members.map(({ name }) => name)).toEqual(["Aninha", "Beto"]);
        expect(result.wholeBillsPaidByMember).toEqual([
            { participationId: ALICE_ID, name: "Aninha", amount: "3.01", count: 1 },
        ]);
    });

    it.each([
        ["impossible start date", { from: "2026-02-30" }],
        ["impossible end date", { to: "2026-02-30" }],
        ["reversed range", { from: "2026-11-30", to: "2026-11-01" }],
    ])("rejects an invalid date range (%s) before querying expenses", async (_label, dates) => {
        await expect(
            service.getHomeInsights(HOME_ID, USER_ID, makeQuery(dates))
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(repository.findInsightsExpenses).not.toHaveBeenCalled();
    });

    it("rejects a range longer than ten years", async () => {
        await expect(
            service.getHomeInsights(
                HOME_ID,
                USER_ID,
                makeQuery({ from: "2026-01-01", to: "2036-01-01" })
            )
        ).rejects.toThrow("Selecione um período de até 120 meses.");
        expect(repository.findInsightsExpenses).not.toHaveBeenCalled();
    });

    it("rejects participation and subgroup filters outside the available residence scope", async () => {
        repository.hasParticipationInHome.mockResolvedValue(false);
        await expect(
            service.getHomeInsights(
                HOME_ID,
                USER_ID,
                makeQuery({ participationId: "foreign-participation" })
            )
        ).rejects.toBeInstanceOf(BadRequestException);

        repository.hasParticipationInHome.mockResolvedValue(true);
        repository.hasVisibleSubgroup.mockResolvedValue(false);
        await expect(
            service.getHomeInsights(HOME_ID, USER_ID, makeQuery({ subgroupId: "foreign-subgroup" }))
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(repository.findInsightsExpenses).not.toHaveBeenCalled();
    });

    it("does not read financial data when the requester has no active residence membership", async () => {
        residenceAccess.requireMembership.mockRejectedValue(new NotFoundException());

        await expect(service.getHomeInsights(HOME_ID, USER_ID, makeQuery())).rejects.toBeInstanceOf(
            NotFoundException
        );
        expect(repository.findInsightsExpenses).not.toHaveBeenCalled();
    });

    it("validates filter scope and forwards authorized filters to the repository", async () => {
        await service.getHomeInsights(
            HOME_ID,
            USER_ID,
            makeQuery({ participationId: ALICE_ID, subgroupId: "group-id" })
        );

        expect(repository.hasParticipationInHome).toHaveBeenCalledWith(HOME_ID, ALICE_ID);
        expect(repository.hasVisibleSubgroup).toHaveBeenCalledWith(HOME_ID, "group-id", USER_ID);
        expect(repository.findInsightsExpenses).toHaveBeenCalledWith(
            HOME_ID,
            USER_ID,
            "2026-11-01",
            "2026-11-30",
            "group-id"
        );
    });
});

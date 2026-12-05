import type { ExpenseInsightsQueryDto } from "./dto/expense-insights-query.dto.js";
import type { ExpensesRepository } from "./expenses.repository.js";

type InsightsExpenses = Awaited<ReturnType<ExpensesRepository["findInsightsExpenses"]>>;
type InsightExpense = InsightsExpenses[number];
type InsightAllocation = InsightExpense["rateio_despesa"][number];

type MemberTotals = {
    participationId: string;
    name: string;
    active: boolean;
    due: bigint;
    paid: bigint;
    pending: bigint;
    overdue: bigint;
    paidCount: number;
    pendingCount: number;
    overdueCount: number;
};

type MonthlyTotals = { due: bigint; paid: bigint; pending: bigint; overdue: bigint };

type OverdueAllocation = {
    id: string;
    expenseId: string;
    description: string;
    participationId: string;
    memberName: string;
    subgroupName: string | null;
    dueDate: string;
    overdueDays: number;
    amount: string;
};

type WholeBillTotals = {
    participationId: string | null;
    name: string;
    amount: bigint;
    count: number;
};

function centsFromText(value: string) {
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

function centsFromDecimal(value: { toFixed: (digits: number) => string }) {
    return centsFromText(value.toFixed(2));
}

function compareMoneyDescending(left: string, right: string) {
    const difference = centsFromText(right) - centsFromText(left);
    return difference === 0n ? 0 : difference > 0n ? 1 : -1;
}

function decimalFromCents(cents: bigint) {
    const sign = cents < 0n ? "-" : "";
    const absolute = cents < 0n ? -cents : cents;
    return `${sign}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}

function percentage(part: bigint, total: bigint): number | null {
    if (total === 0n) return null;
    const basisPoints = (part * 10_000n + total / 2n) / total;
    return Number(basisPoints) / 100;
}

function monthKeys(from: string, to: string) {
    const months: string[] = [];
    const [startYear, startMonth] = from.slice(0, 7).split("-").map(Number);
    const [endYear, endMonth] = to.slice(0, 7).split("-").map(Number);
    let year = startYear;
    let month = startMonth;
    while (year < endYear || (year === endYear && month <= endMonth)) {
        months.push(`${year}-${String(month).padStart(2, "0")}`);
        month += 1;
        if (month > 12) {
            month = 1;
            year += 1;
        }
    }
    return months;
}

export class ExpenseInsightsBuilder {
    private dueAmount = 0n;
    private paidAmount = 0n;
    private pendingAmount = 0n;
    private overdueAmount = 0n;
    private readonly members = new Map<string, MemberTotals>();
    private readonly monthly: Map<string, MonthlyTotals>;
    private readonly overdueAllocations: OverdueAllocation[] = [];

    constructor(
        private readonly expenses: InsightsExpenses,
        private readonly query: ExpenseInsightsQueryDto,
        private readonly today: string
    ) {
        this.monthly = new Map(
            monthKeys(this.query.from, this.query.to).map((month) => [
                month,
                { due: 0n, paid: 0n, pending: 0n, overdue: 0n },
            ])
        );
    }

    build() {
        const allocations = this.selectAllocations();
        this.aggregateAllocations(allocations);
        const unallocatedExpenses = this.expenses.filter(
            (expense) => expense.rateio_despesa.length === 0
        );
        const wholeBills = this.aggregateWholeBills();
        this.sortOverdueAllocations();

        return {
            period: this.buildPeriod(),
            summary: this.buildSummary(unallocatedExpenses),
            members: this.buildMembers(),
            wholeBillsPaidByMember: this.buildWholeBills(wholeBills),
            monthly: this.buildMonthly(),
            overdueAllocations: this.buildOverdueAllocations(),
        };
    }

    private selectAllocations() {
        const selectedStatus = this.query.status ?? "ALL";
        const selectedAllocations = this.expenses.flatMap((expense) =>
            expense.rateio_despesa
                .filter(
                    (allocation) =>
                        !this.query.participationId ||
                        allocation.participacao_id === this.query.participationId
                )
                .map((allocation) => ({
                    expense,
                    allocation,
                    overdue:
                        !allocation.pago &&
                        expense.data_vencimento !== null &&
                        expense.data_vencimento.toISOString().slice(0, 10) < this.today,
                }))
        );

        return selectedAllocations.filter(({ allocation, overdue }) => {
            if (selectedStatus === "PAID") return allocation.pago;
            if (selectedStatus === "PENDING") return !allocation.pago;
            if (selectedStatus === "OVERDUE") return overdue;
            return true;
        });
    }

    private aggregateAllocations(
        allocations: { expense: InsightExpense; allocation: InsightAllocation; overdue: boolean }[]
    ) {
        for (const row of allocations) {
            const amount = centsFromDecimal(row.allocation.valor_devido);
            const dueDate = row.expense.data_vencimento?.toISOString().slice(0, 10);
            const isOverdue = row.overdue && dueDate !== undefined;
            this.dueAmount += amount;
            if (row.allocation.pago) this.paidAmount += amount;
            else this.pendingAmount += amount;
            if (isOverdue) this.overdueAmount += amount;

            const member = this.members.get(row.allocation.participacao_id) ?? {
                participationId: row.allocation.participacao_id,
                name:
                    row.allocation.participacao.usuario.apelido ||
                    row.allocation.participacao.usuario.nome,
                active: row.allocation.participacao.data_saida === null,
                due: 0n,
                paid: 0n,
                pending: 0n,
                overdue: 0n,
                paidCount: 0,
                pendingCount: 0,
                overdueCount: 0,
            };
            member.due += amount;
            if (row.allocation.pago) {
                member.paid += amount;
                member.paidCount += 1;
            } else {
                member.pending += amount;
                member.pendingCount += 1;
            }
            if (isOverdue && dueDate !== undefined) {
                member.overdue += amount;
                member.overdueCount += 1;
                const dueDateValue = new Date(`${dueDate}T00:00:00.000Z`);
                const todayValue = new Date(`${this.today}T00:00:00.000Z`);
                const overdueDays = Math.floor(
                    (todayValue.valueOf() - dueDateValue.valueOf()) / 86_400_000
                );
                this.overdueAllocations.push({
                    id: row.allocation.id,
                    expenseId: row.expense.id,
                    description: row.expense.descricao,
                    participationId: row.allocation.participacao_id,
                    memberName: member.name,
                    subgroupName: row.expense.subgrupo?.nome ?? null,
                    dueDate,
                    overdueDays,
                    amount: decimalFromCents(amount),
                });
            }
            this.members.set(member.participationId, member);

            if (dueDate) {
                const month = this.monthly.get(dueDate.slice(0, 7));
                if (month) {
                    month.due += amount;
                    if (row.allocation.pago) month.paid += amount;
                    else month.pending += amount;
                    if (isOverdue) month.overdue += amount;
                }
            }
        }
    }

    private aggregateWholeBills() {
        const wholeBills = new Map<string, WholeBillTotals>();
        for (const expense of this.expenses) {
            if (expense.status !== "QUITADA") continue;
            const payer = expense.participacao;
            if (this.query.participationId && payer?.id !== this.query.participationId) continue;
            const key = payer?.id ?? "unknown";
            const entry = wholeBills.get(key) ?? {
                participationId: payer?.id ?? null,
                name: payer
                    ? payer.usuario.apelido || payer.usuario.nome
                    : "Responsável não informado",
                amount: 0n,
                count: 0,
            };
            entry.amount += centsFromDecimal(expense.valor_total);
            entry.count += 1;
            wholeBills.set(key, entry);
        }
        return wholeBills;
    }

    private sortOverdueAllocations() {
        this.overdueAllocations.sort(
            (left, right) =>
                right.overdueDays - left.overdueDays ||
                compareMoneyDescending(left.amount, right.amount) ||
                left.memberName.localeCompare(right.memberName, "pt-BR")
        );
    }

    private buildPeriod() {
        return {
            from: this.query.from,
            to: this.query.to,
            timeZone: "America/Fortaleza",
            today: this.today,
        };
    }

    private buildSummary(unallocatedExpenses: InsightExpense[]) {
        return {
            dueAmount: decimalFromCents(this.dueAmount),
            paidAmount: decimalFromCents(this.paidAmount),
            pendingAmount: decimalFromCents(this.pendingAmount),
            overdueAmount: decimalFromCents(this.overdueAmount),
            paidPercentage: percentage(this.paidAmount, this.dueAmount),
            unallocatedExpenseCount: unallocatedExpenses.length,
            unallocatedExpenseAmount: decimalFromCents(
                unallocatedExpenses.reduce(
                    (sum, expense) => sum + centsFromDecimal(expense.valor_total),
                    0n
                )
            ),
        };
    }

    private buildMembers() {
        return [...this.members.values()]
            .map((member) => ({
                participationId: member.participationId,
                name: member.name,
                active: member.active,
                dueAmount: decimalFromCents(member.due),
                paidAmount: decimalFromCents(member.paid),
                pendingAmount: decimalFromCents(member.pending),
                overdueAmount: decimalFromCents(member.overdue),
                paidPercentage: percentage(member.paid, member.due),
                paidCount: member.paidCount,
                pendingCount: member.pendingCount,
                overdueCount: member.overdueCount,
            }))
            .sort(
                (left, right) =>
                    compareMoneyDescending(left.overdueAmount, right.overdueAmount) ||
                    compareMoneyDescending(left.pendingAmount, right.pendingAmount) ||
                    left.name.localeCompare(right.name, "pt-BR")
            );
    }

    private buildWholeBills(wholeBills: Map<string, WholeBillTotals>) {
        return [...wholeBills.values()]
            .map((member) => ({
                participationId: member.participationId,
                name: member.name,
                amount: decimalFromCents(member.amount),
                count: member.count,
            }))
            .sort(
                (left, right) =>
                    compareMoneyDescending(left.amount, right.amount) ||
                    left.name.localeCompare(right.name, "pt-BR")
            );
    }

    private buildMonthly() {
        return [...this.monthly.entries()].map(([month, values]) => ({
            month,
            dueAmount: decimalFromCents(values.due),
            paidAmount: decimalFromCents(values.paid),
            pendingAmount: decimalFromCents(values.pending),
            overdueAmount: decimalFromCents(values.overdue),
        }));
    }

    private buildOverdueAllocations() {
        return this.overdueAllocations;
    }
}

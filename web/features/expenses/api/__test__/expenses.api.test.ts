import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import {
    createExpense,
    createExpenseSubgroup,
    deleteExpense,
    deleteExpenseSubgroup,
    getExpenseHomeMembers,
    getExpenseInsights,
    getExpenses,
    updateExpense,
} from "../expenses.api";

vi.mock("@/services/api", () => ({
    api: {
        get: vi.fn(),
        post: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
    },
}));

const body = {
    description: "Internet",
    amount: "120.00",
    date: "2026-10-12",
    subgroupId: null,
    paymentStatus: "PENDING" as const,
};
const expense = { id: "expense-id", ...body, subgroup: null, paidBy: null, paidAt: null };

describe("expenses API client", () => {
    beforeEach(() => vi.clearAllMocks());

    it("loads the expense list", async () => {
        vi.mocked(api.get).mockResolvedValue({ data: [expense] });

        await expect(getExpenses()).resolves.toEqual([expense]);
        expect(api.get).toHaveBeenCalledWith("/expenses", { params: { scope: "HOME" } });
    });

    it("creates an expense without requiring a subgroup or a house field", async () => {
        vi.mocked(api.post).mockResolvedValue({ data: expense });

        await expect(createExpense(body)).resolves.toEqual(expense);
        expect(api.post).toHaveBeenCalledWith("/expenses", body);
    });

    it("loads residents for a residence and creates a subgroup", async () => {
        const members = [{ id: "member-id", name: "Ana" }];
        const subgroup = {
            id: "group-id",
            name: "Café",
            homeId: "home-id",
            homeName: "Grifinória",
            members: ["Ana"],
        };
        vi.mocked(api.get).mockResolvedValue({ data: members });
        vi.mocked(api.post).mockResolvedValue({ data: subgroup });

        await expect(getExpenseHomeMembers("home-id")).resolves.toEqual(members);
        expect(api.get).toHaveBeenCalledWith("/expenses/homes/home-id/members");
        await expect(
            createExpenseSubgroup({ homeId: "home-id", name: "Café", memberIds: ["member-id"] })
        ).resolves.toEqual(subgroup);
        expect(api.post).toHaveBeenCalledWith("/expenses/subgroups", {
            homeId: "home-id",
            name: "Café",
            memberIds: ["member-id"],
        });
    });

    it("requests residence Insights with the selected date, resident, subgroup, and status filters", async () => {
        const query = {
            from: "2026-11-01",
            to: "2026-11-30",
            participationId: "member-id",
            subgroupId: "group-id",
            status: "OVERDUE" as const,
        };
        const result = {
            period: {
                from: query.from,
                to: query.to,
                timeZone: "America/Fortaleza",
                today: "2026-11-27",
            },
            summary: {
                dueAmount: "30.00",
                paidAmount: "0.00",
                pendingAmount: "30.00",
                overdueAmount: "30.00",
                paidPercentage: 0,
                unallocatedExpenseCount: 0,
                unallocatedExpenseAmount: "0.00",
            },
            members: [],
            wholeBillsPaidByMember: [],
            monthly: [],
            overdueAllocations: [],
        };
        vi.mocked(api.get).mockResolvedValue({ data: result });

        await expect(getExpenseInsights("home-id", query)).resolves.toEqual(result);
        expect(api.get).toHaveBeenCalledWith("/expenses/homes/home-id/insights", {
            params: query,
        });
    });

    it("updates an expense and its payment status", async () => {
        const paidExpense = { ...expense, paymentStatus: "PAID" };
        vi.mocked(api.put).mockResolvedValue({ data: paidExpense });

        await expect(
            updateExpense("expense-id", { ...body, paymentStatus: "PAID" })
        ).resolves.toEqual(paidExpense);
        expect(api.put).toHaveBeenCalledWith("/expenses/expense-id", {
            ...body,
            paymentStatus: "PAID",
        });
    });

    it("deletes an expense", async () => {
        vi.mocked(api.delete).mockResolvedValue({ data: undefined });

        await expect(deleteExpense("expense-id")).resolves.toBeUndefined();
        expect(api.delete).toHaveBeenCalledWith("/expenses/expense-id");
    });

    it("deletes a subgroup through the subgroup endpoint", async () => {
        vi.mocked(api.delete).mockResolvedValue({ data: { id: "group-id", deleted: true } });

        await expect(deleteExpenseSubgroup("group-id")).resolves.toEqual({
            id: "group-id",
            deleted: true,
        });
        expect(api.delete).toHaveBeenCalledWith("/expenses/subgroups/group-id");
    });
});

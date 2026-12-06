import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AuthContext } from "@/providers/AuthProvider";
import {
    createExpenseSubgroup,
    deleteExpenseSubgroup,
    getAllExpenseSubgroups,
    getExpenseHomeMembers,
    getExpenseHomes,
    getExpenses,
    updateExpenseSubgroup,
} from "@/features/expenses/api/expenses.api";
import { getResidences } from "@/features/residences/api/residences.api";
import SubgroupsPage from "../SubgroupsPage";

vi.mock("@/components/layout/AppPageHeader", () => ({ AppPageHeader: () => null }));
vi.mock("@/components/layout/AppSidebar", () => ({ AppSidebar: () => null }));
vi.mock("@/features/expenses/api/expenses.api", () => ({
    createExpenseSubgroup: vi.fn(),
    deleteExpenseSubgroup: vi.fn(),
    getAllExpenseSubgroups: vi.fn(),
    getExpenseHomeMembers: vi.fn(),
    getExpenseHomes: vi.fn(),
    getExpenses: vi.fn(),
    updateExpenseSubgroup: vi.fn(),
}));
vi.mock("@/features/residences/api/residences.api", () => ({ getResidences: vi.fn() }));

const residence = {
    id: "home-1",
    name: "Lufa-Lufa",
    city: null,
    neighborhood: null,
    status: "ATIVA",
    membership: { id: "membership-1", role: "LIDER" as const, canEditContent: null },
    creationEditPolicy: "LIDERES" as const,
};
const groups = [
    {
        id: "group-1",
        name: "Lufa-Lufa",
        homeId: "home-1",
        homeName: "Lufa-Lufa",
        members: ["Willa", "Yo"],
        memberIds: ["member-1", "member-2"],
        memberDetails: [
            { id: "member-1", name: "Willa" },
            { id: "member-2", name: "Yo" },
        ],
        canEdit: true,
    },
    {
        id: "group-2",
        name: "Mercado",
        homeId: "home-1",
        homeName: "Lufa-Lufa",
        members: ["Yo"],
        memberIds: ["member-2"],
        memberDetails: [{ id: "member-2", name: "Yo" }],
        canEdit: false,
    },
];
const expenses = [
    {
        id: "expense-1",
        description: "Energia",
        amount: "80.00",
        totalAmount: "80.00",
        date: "2026-12-01",
        homeId: "home-1",
        subgroup: { id: "group-1", nome: "Lufa-Lufa" },
        paymentStatus: "PENDING" as const,
        paidBy: null,
        paidAt: null,
        scope: "HOME" as const,
    },
    {
        id: "expense-2",
        description: "Carne",
        amount: "19.95",
        totalAmount: "19.95",
        date: "2026-12-02",
        homeId: "home-1",
        subgroup: { id: "group-1", nome: "Lufa-Lufa" },
        paymentStatus: "PENDING" as const,
        paidBy: null,
        paidAt: null,
        scope: "HOME" as const,
    },
];

function renderPage() {
    return render(
        <AuthContext.Provider
            value={{ user: { id: "user-1", email: "test@example.com", name: "Antônio" }, loading: false, logout: vi.fn(), refreshUser: vi.fn() }}
        >
            <SubgroupsPage />
        </AuthContext.Provider>
    );
}

describe("SubgroupsPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getExpenseHomes).mockResolvedValue([{ id: "home-1", name: "Lufa-Lufa" }]);
        vi.mocked(getResidences).mockResolvedValue([residence]);
        vi.mocked(getAllExpenseSubgroups).mockResolvedValue(groups);
        vi.mocked(getExpenses).mockResolvedValue(expenses);
        vi.mocked(getExpenseHomeMembers).mockResolvedValue([
            { id: "member-1", name: "Willa" },
            { id: "member-2", name: "Yo" },
            { id: "member-3", name: "Tester" },
        ]);
        vi.mocked(updateExpenseSubgroup).mockImplementation(async (_id, data) => ({
            ...groups[0],
            name: data.name,
            memberIds: data.memberIds,
        }));
        vi.mocked(createExpenseSubgroup).mockResolvedValue(groups[0]);
        vi.mocked(deleteExpenseSubgroup).mockResolvedValue({ id: "group-1", deleted: true });
    });

    it("calculates real metrics and changes details when a subgroup is selected", async () => {
        const user = userEvent.setup();
        renderPage();

        expect(await screen.findByText("Despesas vinculadas")).toBeInTheDocument();
        const summary = screen.getByRole("region", { name: "Resumo dos subgrupos" });
        expect([...summary.querySelectorAll("strong")].map((item) => item.textContent)).toEqual([
            "2",
            "2",
            "2",
        ]);
        expect(screen.getByRole("row", { name: /Energia/ })).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: /Mercado.*1 membro.*0 despesas/ }));
        expect(await screen.findByRole("heading", { name: "Mercado" })).toBeInTheDocument();
        expect(screen.queryByRole("row", { name: /Energia/ })).not.toBeInTheDocument();
        expect(screen.getByText("Nenhuma despesa vinculada.")).toBeInTheDocument();
    });

    it("adds only eligible residents to the selected subgroup", async () => {
        const user = userEvent.setup();
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: "Adicionar membro" }));

        const dialog = await screen.findByRole("dialog", { name: "Adicionar membro" });
        expect(within(dialog).queryByRole("option", { name: "Willa" })).not.toBeInTheDocument();
        await user.click(within(dialog).getByRole("combobox", { name: "Morador" }));
        await user.click(await screen.findByRole("option", { name: "Tester" }));
        await user.click(within(dialog).getByRole("button", { name: "Adicionar membro" }));

        await waitFor(() =>
            expect(updateExpenseSubgroup).toHaveBeenCalledWith("group-1", {
                homeId: "home-1",
                name: "Lufa-Lufa",
                memberIds: ["member-1", "member-2", "member-3"],
            })
        );
    });

    it("creates a subgroup with authorized resident participants", async () => {
        const user = userEvent.setup();
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: "Criar subgrupo" }));
        const dialog = await screen.findByRole("dialog", { name: "Criar subgrupo" });
        await user.type(within(dialog).getByLabelText(/^Nome do subgrupo/), "Café da manhã");
        await user.click(within(dialog).getByRole("checkbox", { name: "Willa" }));
        await user.click(within(dialog).getByRole("button", { name: "Criar subgrupo" }));

        await waitFor(() =>
            expect(createExpenseSubgroup).toHaveBeenCalledWith({
                homeId: "home-1",
                name: "Café da manhã",
                memberIds: ["member-1"],
            })
        );
        expect(await screen.findByRole("status")).toHaveTextContent("Subgrupo criado com sucesso.");
    });

    it("hides management controls for a subgroup the user cannot edit", async () => {
        const user = userEvent.setup();
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: /Mercado.*1 membro.*0 despesas/ }));
        expect(await screen.findByRole("heading", { name: "Mercado" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Editar Mercado" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Excluir Mercado" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Adicionar membro" })).not.toBeInTheDocument();
    });

    it("requires confirmation before removing a member and leaves membership unchanged on cancel", async () => {
        const user = userEvent.setup();
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: "Remover Willa" }));
        const dialog = await screen.findByRole("alertdialog", { name: "Remover membro" });
        expect(dialog).toHaveTextContent("Tem certeza que deseja remover o membro Willa deste subgrupo?");
        await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
        expect(updateExpenseSubgroup).not.toHaveBeenCalled();
        expect(screen.getByText("Willa")).toBeInTheDocument();
    });

    it("confirms participant removal, preserves the remaining set, and restores focus", async () => {
        const user = userEvent.setup();
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        const removeButton = screen.getByRole("button", { name: "Remover Willa" });
        await user.click(removeButton);
        const dialog = await screen.findByRole("alertdialog", { name: "Remover membro" });
        expect(within(dialog).getByRole("button", { name: "Remover" })).toHaveFocus();
        await user.click(within(dialog).getByRole("button", { name: "Remover" }));
        await waitFor(() =>
            expect(updateExpenseSubgroup).toHaveBeenCalledWith("group-1", {
                homeId: "home-1",
                name: "Lufa-Lufa",
                memberIds: ["member-2"],
            })
        );
        expect(removeButton).toHaveFocus();
    });

    it("preserves members and reports an error when a confirmed removal fails", async () => {
        const user = userEvent.setup();
        vi.mocked(updateExpenseSubgroup).mockRejectedValueOnce({ message: "Falha ao remover." });
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: "Remover Willa" }));
        const dialog = await screen.findByRole("alertdialog", { name: "Remover membro" });
        await user.click(within(dialog).getByRole("button", { name: "Remover" }));
        expect(await within(dialog).findByRole("alert")).toHaveTextContent("Falha ao remover.");
        expect(screen.getByText("Willa")).toBeInTheDocument();
    });

    it("disables repeated confirmation while participant removal is pending", async () => {
        const user = userEvent.setup();
        vi.mocked(updateExpenseSubgroup).mockImplementationOnce(
            () => new Promise((resolve) => setTimeout(() => resolve(groups[0]), 60))
        );
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: "Remover Willa" }));
        const dialog = await screen.findByRole("alertdialog", { name: "Remover membro" });
        const confirm = within(dialog).getByRole("button", { name: "Remover" });
        await user.click(confirm);
        expect(within(dialog).getByRole("button", { name: "Removendo…" })).toBeDisabled();
        expect(updateExpenseSubgroup).toHaveBeenCalledTimes(1);
        await screen.findByRole("status");
    });

    it("does not allow removing the final participant", async () => {
        vi.mocked(getAllExpenseSubgroups).mockResolvedValue([{ ...groups[1], canEdit: true }]);
        renderPage();
        await screen.findByRole("heading", { name: "Mercado" });
        expect(screen.getByRole("button", { name: "Remover Yo" })).toBeDisabled();
        expect(updateExpenseSubgroup).not.toHaveBeenCalled();
    });

    it("soft-deletes a subgroup only after confirming", async () => {
        const user = userEvent.setup();
        vi.mocked(getAllExpenseSubgroups)
            .mockResolvedValueOnce(groups)
            .mockResolvedValueOnce([groups[1]]);
        renderPage();
        await screen.findByRole("heading", { name: "Lufa-Lufa" });
        await user.click(screen.getByRole("button", { name: "Excluir Lufa-Lufa" }));
        const dialog = await screen.findByRole("alertdialog", { name: "Remover subgrupo" });
        expect(deleteExpenseSubgroup).not.toHaveBeenCalled();
        await user.click(within(dialog).getByRole("button", { name: "Remover" }));
        await waitFor(() => expect(deleteExpenseSubgroup).toHaveBeenCalledWith("group-1"));
        expect(await screen.findByRole("heading", { name: "Mercado" })).toBeInTheDocument();
    });

    it("shows a residence prompt when no residence is available", async () => {
        vi.mocked(getExpenseHomes).mockResolvedValue([]);
        vi.mocked(getAllExpenseSubgroups).mockResolvedValue([]);
        vi.mocked(getExpenses).mockResolvedValue([]);
        vi.mocked(getResidences).mockResolvedValue([]);
        renderPage();
        expect(await screen.findByText("Associe-se a uma residência para acessar os subgrupos")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Criar subgrupo" })).not.toBeInTheDocument();
    });

    it("shows load errors instead of inventing subgroup data", async () => {
        vi.mocked(getExpenses).mockRejectedValueOnce({ message: "Falha ao carregar despesas." });
        renderPage();
        expect(await screen.findByRole("alert")).toHaveTextContent("Falha ao carregar despesas.");
        expect(screen.queryByRole("button", { name: /Lufa-Lufa.*2 membros/ })).not.toBeInTheDocument();
    });
});

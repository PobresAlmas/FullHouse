import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsPage } from "../SettingsPage";

const mocks = vi.hoisted(() => ({
    user: { id: "user-1", name: "Ana Silva", nickname: "Nina" },
    residences: vi.fn(),
    members: vi.fn(),
    permissionSettings: vi.fn(),
    updateResidenceName: vi.fn(),
    updatePermission: vi.fn(),
    updateMemberAccess: vi.fn(),
    preferences: vi.fn(),
    updatePreferences: vi.fn(),
    setTheme: vi.fn(),
    categories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
    notifications: vi.fn(),
    markRead: vi.fn(),
    subscribeNotifications: vi.fn(() => () => undefined),
    homeTaskPeriod: vi.fn(),
    updateHomeTaskPeriod: vi.fn(),
    textSize: "DEFAULT" as "DEFAULT" | "LARGE" | "EXTRA_LARGE",
    setTextSize: vi.fn(),
}));

vi.mock("@/features/auth/hooks/useAuth", () => ({
    useAuth: () => ({ user: mocks.user, loading: false }),
}));
vi.mock("@/features/residences/api/residences.api", () => ({
    getResidences: mocks.residences,
    getResidenceMembers: mocks.members,
    getResidencePermissionSettings: mocks.permissionSettings,
    updateResidenceName: mocks.updateResidenceName,
    updateResidencePermissionSettings: mocks.updatePermission,
    updateResidenceMemberAccess: mocks.updateMemberAccess,
    RESIDENCE_MEMBERSHIP_CHANGED_EVENT: "fullhouse:residence-membership-changed",
}));
vi.mock("@/features/pantry/api/pantry.api", () => ({
    getPantryCategories: mocks.categories,
    createPantryCategory: mocks.createCategory,
    updatePantryCategory: mocks.updateCategory,
    deletePantryCategory: mocks.deleteCategory,
}));
vi.mock("@/features/settings/api/settings.api", () => ({
    getResidencePreferences: mocks.preferences,
    updateResidencePreferences: mocks.updatePreferences,
}));
vi.mock("@/features/profile/api/home-task-period.api", () => ({
    getHomeTaskPeriod: mocks.homeTaskPeriod,
    updateHomeTaskPeriod: mocks.updateHomeTaskPeriod,
    HOME_TASK_PERIOD_CHANGED_EVENT: "fullhouse:home-task-period-changed",
}));
vi.mock("@/providers/ThemeProvider", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/providers/ThemeProvider")>()),
    useTheme: () => ({ theme: "light", setTheme: mocks.setTheme }),
}));
vi.mock("@/providers/TextSizeProvider", () => ({
    useOptionalTextSize: () => null,
    useTextSize: () => ({
        textSize: mocks.textSize,
        loading: false,
        saving: false,
        error: "",
        setTextSize: mocks.setTextSize,
    }),
}));
vi.mock("@/features/notifications/api/notifications.api", () => ({
    getNotifications: mocks.notifications,
    markNotificationRead: mocks.markRead,
    subscribeNotifications: mocks.subscribeNotifications,
}));
const house = {
    id: "home-1",
    name: "Casa Verde",
    city: "Fortaleza",
    neighborhood: "Centro",
    status: "ATIVA",
    membership: { id: "member-1", role: "LIDER" as const },
    creationEditPolicy: "TODOS" as const,
};

describe("SettingsPage", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.residences.mockResolvedValue([house]);
        mocks.members.mockResolvedValue([
            { id: "member-1", name: "Ana Silva", role: "LIDER" },
            { id: "member-2", name: "João Lima", role: "MORADOR" },
        ]);
        mocks.permissionSettings.mockResolvedValue({
            residenceId: "home-1",
            creationEditPolicy: "TODOS",
            canManage: true,
        });
        mocks.updateResidenceName.mockResolvedValue({ ...house, name: "Nova Casa" });
        mocks.updatePermission.mockResolvedValue({
            residenceId: "home-1",
            creationEditPolicy: "LIDERES",
            canManage: true,
        });
        mocks.preferences.mockResolvedValue({
            notifications: {
                newTasks: true,
                newExpenses: true,
                upcomingDueDates: true,
                residentInvitations: true,
                houseUpdates: false,
            },
            pantry: { expirationNoticeDays: 5, showExpired: true },
            finance: { dueNoticeDays: 5, showOverdue: true },
            pets: { vaccineReminders: true, dewormingReminders: true, appointmentReminders: true },
        });
        mocks.updatePreferences.mockImplementation(async (_id, update) => ({
            ...(await mocks.preferences()),
            ...update,
        }));
        mocks.categories.mockResolvedValue([{ id: "cat-1", name: "Bebidas" }]);
        mocks.createCategory.mockResolvedValue({ id: "cat-2", name: "Temperos" });
        mocks.notifications.mockResolvedValue({ items: [], unreadCount: 0, nextCursor: null });
        mocks.markRead.mockResolvedValue({ id: "notification-1", lida: true });
        mocks.homeTaskPeriod.mockResolvedValue("DAY");
        mocks.updateHomeTaskPeriod.mockImplementation(async (period) => period);
        mocks.textSize = "DEFAULT";
    });

    it("shows the inner navigation and real residence data, then saves the house name", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="house" tab="general" />);

        expect(await screen.findByDisplayValue("Casa Verde")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Minha conta" })).toHaveAttribute(
            "href",
            "/settings?section=account"
        );
        fireEvent.change(screen.getByLabelText("Nome da casa"), {
            target: { value: "Nova Casa" },
        });
        await user.click(screen.getByRole("button", { name: "Editar" }));

        await waitFor(() =>
            expect(mocks.updateResidenceName).toHaveBeenCalledWith("home-1", "Nova Casa")
        );
    });

    it("shows the text-size selector inside Appearance and updates the shared choice", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="preferences" tab="general" />);

        const appearance = await screen.findByRole("heading", { name: "Aparência" });
        const card = appearance.closest("section");
        expect(card).not.toBeNull();
        expect(screen.getByText("Ajuste o tamanho dos textos em todo o FullHouse.")).toBeInTheDocument();
        const large = screen.getByRole("radio", { name: "Grande" });
        const defaultOption = screen.getByRole("radio", { name: "Padrão" });
        expect(defaultOption).toBeChecked();
        expect(defaultOption.closest("label")).toHaveClass("bg-[#edf5e9]");
        await user.click(large);
        expect(mocks.setTextSize).toHaveBeenCalledWith("LARGE");
    });

    it("renders only real resident names and roles", async () => {
        render(<SettingsPage section="members" tab="general" />);

        expect(await screen.findByText("João Lima")).toBeInTheDocument();
        expect(screen.getByText("Líder")).toBeInTheDocument();
        expect(mocks.members).toHaveBeenCalledWith("home-1");
    });

    it("saves an individual resident's permission override", async () => {
        const user = userEvent.setup();
        mocks.members.mockResolvedValue([
            {
                id: "member-1",
                userId: "user-1",
                name: "Ana Silva",
                role: "LIDER",
                canManage: true,
                canEditContent: true,
            },
            {
                id: "member-2",
                userId: "user-2",
                name: "João Lima",
                role: "MORADOR",
                canManage: false,
                canEditContent: true,
            },
        ]);
        mocks.updateMemberAccess.mockResolvedValue({
            id: "member-2",
            userId: "user-2",
            name: "João Lima",
            role: "MORADOR",
            canManage: false,
            canEditContent: false,
        });
        render(<SettingsPage section="permissions" tab="general" />);
        await user.click(await screen.findByRole("combobox", { name: "Permissão de João Lima" }));
        await user.click(screen.getByRole("option", { name: "Somente leitura" }));
        await waitFor(() =>
            expect(mocks.updateMemberAccess).toHaveBeenCalledWith("home-1", "member-2", false)
        );
    });

    it("shows actual notifications and marks them as read", async () => {
        const user = userEvent.setup();
        mocks.notifications.mockResolvedValue({
            items: [
                {
                    id: "notification-1",
                    titulo: "Seu interesse foi aceito",
                    mensagem: "O anunciante aceitou conversar sobre o quarto.",
                    lida: false,
                    criadoEm: "2026-11-20T12:00:00.000Z",
                    entidadeTipo: "NEGOCIACAO_QUARTO",
                    entidadeId: "negotiation-1",
                    negotiationId: "negotiation-1",
                    convite: null,
                },
            ],
            unreadCount: 1,
            nextCursor: "cursor-1",
        });
        render(<SettingsPage section="notifications" tab="general" />);

        const link = await screen.findByRole("link", { name: "Seu interesse foi aceito" });
        expect(link).toHaveAttribute("href", "/rooms/negotiations/negotiation-1");
        expect(link).toContainElement(
            screen.getByText("O anunciante aceitou conversar sobre o quarto.")
        );
        const markRead = screen.getByRole("button", { name: "Marcar como lida" });
        expect(link).not.toContainElement(markRead);
        await user.click(markRead);
        await waitFor(() => expect(mocks.markRead).toHaveBeenCalledWith("notification-1"));
    });

    it("loads and creates pantry categories through the existing API", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="preferences" tab="categories" />);

        expect(await screen.findByText("Bebidas")).toBeInTheDocument();
        await user.click(screen.getAllByRole("button", { name: "Adicionar categoria" })[0]);
        await user.type(screen.getByLabelText("Nova categoria"), "Temperos");
        await user.click(screen.getAllByRole("button", { name: "Adicionar categoria" })[1]);

        await waitFor(() =>
            expect(mocks.createCategory).toHaveBeenCalledWith("home-1", "Temperos")
        );
        expect(await screen.findAllByText("Temperos")).not.toHaveLength(0);
    });

    it("marks the current settings section and preference tab", async () => {
        render(<SettingsPage section="preferences" tab="pantry" />);
        expect(await screen.findByRole("link", { name: "Preferências" })).toHaveAttribute(
            "aria-current",
            "page"
        );
        const tabs = screen.getByRole("navigation", { name: "Abas de preferências" });
        expect(within(tabs).getByRole("link", { name: "Despensa" })).toHaveAttribute(
            "aria-current",
            "page"
        );
    });

    it("applies the selected theme and persists notification changes through the settings API", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="preferences" tab="general" />);

        const themeGroup = await screen.findByRole("group", { name: "Tema da aplicação" });
        expect(within(themeGroup).getByRole("button", { name: "Claro" })).toHaveAttribute(
            "aria-pressed",
            "true"
        );
        await user.click(within(themeGroup).getByRole("button", { name: "Escuro" }));
        expect(mocks.setTheme).toHaveBeenCalledWith("dark");

        await user.click(await screen.findByRole("switch", { name: "Atualizações da casa" }));
        await waitFor(() =>
            expect(mocks.updatePreferences).toHaveBeenCalledWith("home-1", {
                notifications: {
                    newTasks: true,
                    newExpenses: true,
                    upcomingDueDates: true,
                    residentInvitations: true,
                    houseUpdates: true,
                },
            })
        );
        expect(await screen.findByText("Preferências salvas.")).toBeInTheDocument();
    });

    it("persists the personal Home task period from general preferences", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="preferences" tab="general" />);
        const group = await screen.findByRole("radiogroup", {
            name: "Período das tarefas na Home",
        });
        expect(within(group).getByRole("radio", { name: "Hoje" })).toHaveAttribute(
            "aria-checked",
            "true"
        );
        await user.click(within(group).getByRole("radio", { name: "Este mês" }));
        await waitFor(() => expect(mocks.updateHomeTaskPeriod).toHaveBeenCalledWith("MONTH"));
    });

    it("supports arrow-key selection for the Home period radios", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="preferences" tab="general" />);
        const group = await screen.findByRole("radiogroup", {
            name: "Período das tarefas na Home",
        });
        const today = within(group).getByRole("radio", { name: "Hoje" });
        today.focus();
        await user.keyboard("{ArrowRight}");
        expect(within(group).getByRole("radio", { name: "Esta semana" })).toHaveAttribute(
            "aria-checked",
            "true"
        );
        expect(within(group).getByRole("radio", { name: "Esta semana" })).toHaveFocus();
    });

    it("restores the previous Home period when saving from settings fails", async () => {
        const user = userEvent.setup();
        mocks.updateHomeTaskPeriod.mockRejectedValueOnce(new Error("Sem conexão"));
        render(<SettingsPage section="preferences" tab="general" />);
        const group = await screen.findByRole("radiogroup", {
            name: "Período das tarefas na Home",
        });
        await user.click(within(group).getByRole("radio", { name: "Esta semana" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Sem conexão");
        expect(within(group).getByRole("radio", { name: "Hoje" })).toHaveAttribute(
            "aria-checked",
            "true"
        );
    });

    it("keeps personal display preferences available without a residence", async () => {
        mocks.residences.mockResolvedValue([]);
        render(<SettingsPage section="preferences" tab="general" />);
        expect(await screen.findByText("Personalização da Home")).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Categorias" })).not.toBeInTheDocument();
        expect(
            await screen.findByRole("radiogroup", { name: "Período das tarefas na Home" })
        ).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Aparência" })).toBeInTheDocument();
        expect(screen.getByRole("radio", { name: "Padrão" })).toBeChecked();
    });

    it("saves pantry values including false and boundary days", async () => {
        const user = userEvent.setup();
        render(<SettingsPage section="preferences" tab="pantry" />);

        await user.click(await screen.findByRole("combobox"));
        await user.click(screen.getByRole("option", { name: "14 dias" }));
        await waitFor(() =>
            expect(mocks.updatePreferences).toHaveBeenCalledWith("home-1", {
                pantry: { expirationNoticeDays: 14, showExpired: true },
            })
        );
        await user.click(screen.getByRole("switch", { name: "Mostrar itens vencidos" }));
        await waitFor(() =>
            expect(mocks.updatePreferences).toHaveBeenLastCalledWith("home-1", {
                pantry: { expirationNoticeDays: 14, showExpired: false },
            })
        );
    });
});

describe("SettingsPage members", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.residences.mockResolvedValue([house]);
        mocks.members.mockResolvedValue([]);
    });

    it("keeps resident management available without the old listing section or publishing button", async () => {
        render(<SettingsPage section="members" tab="general" />);
        expect(await screen.findByText("Nenhum morador ativo encontrado.")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Anunciar quarto" })).not.toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "Anúncios da residência" })).not.toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Moradores da casa" })).toBeInTheDocument();
    });
});

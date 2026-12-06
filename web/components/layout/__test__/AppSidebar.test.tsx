import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "../AppSidebar";

const authState = vi.hoisted(() => ({
    user: null as { id: string } | null,
    loading: false,
    logout: vi.fn(),
}));
const getResidences = vi.hoisted(() => vi.fn());

vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => authState }));
vi.mock("@/features/residences/api/residences.api", () => ({
    getResidences,
    RESIDENCE_MEMBERSHIP_CHANGED_EVENT: "fullhouse:residence-membership-changed",
}));

describe("AppSidebar", () => {
    beforeEach(() => {
        authState.user = null;
        authState.loading = false;
        authState.logout.mockReset();
        getResidences.mockReset();
    });

    it("links the implemented home and module sections", () => {
        render(<AppSidebar activeSection="finance" noResidence={false} />);

        const navigation = screen.getByRole("navigation", { name: "Navegação principal" });
        expect(navigation.querySelectorAll("a")).toHaveLength(13);
        expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
        expect(screen.getByRole("link", { name: "Tarefas" })).toHaveAttribute("href", "/tasks");
        expect(screen.getByRole("link", { name: "Configurações" })).toHaveAttribute(
            "href",
            "/settings"
        );
        expect(screen.getByRole("link", { name: "Financeiro" })).toHaveAttribute(
            "aria-current",
            "page"
        );
        expect(screen.getByRole("link", { name: "Subgrupos" })).toHaveAttribute(
            "href",
            "/subgroups"
        );
        expect(screen.getByRole("link", { name: "Insights" })).toHaveAttribute(
            "href",
            "/finance/insights"
        );
        const links = [...navigation.querySelectorAll("a")].map((link) => link.textContent);
        expect(links.indexOf("Subgrupos")).toBe(links.indexOf("Financeiro") + 1);
        expect(links.indexOf("Insights")).toBe(links.indexOf("Subgrupos") + 1);
        expect(screen.getByRole("link", { name: "Despensa" })).toHaveAttribute("href", "/pantry");
        expect(screen.getByRole("link", { name: "Lista de compras" })).toHaveAttribute(
            "href",
            "/shopping-list"
        );
        expect(screen.getByRole("link", { name: "Pets" })).toHaveAttribute("href", "/pets");
        expect(screen.getByRole("link", { name: "Chat da casa" })).toHaveAttribute("href", "/chat");
        expect(screen.getByRole("link", { name: "Regras" })).toHaveAttribute("href", "/rules");
        expect(screen.getByRole("link", { name: "Reuniões" })).toHaveAttribute("href", "/meetings");
        expect(screen.getByRole("link", { name: "Anúncios" })).toHaveAttribute("href", "/listings");
        expect(links.indexOf("Anúncios")).toBe(links.indexOf("Reuniões") + 1);
        expect(links.indexOf("Configurações")).toBe(links.indexOf("Anúncios") + 1);
        expect(screen.queryByRole("link", { name: "Quartos" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Perfil" })).not.toBeInTheDocument();
        expect(screen.getByText("Nenhuma casa associada")).toBeInTheDocument();
    });

    it("logs out from the understated bottom menu item", () => {
        render(<AppSidebar activeSection="home" noResidence={false} />);

        const sidebar = screen.getByRole("complementary");
        fireEvent.click(screen.getByRole("button", { name: "Sair" }));

        expect(authState.logout).toHaveBeenCalledOnce();
        expect(sidebar).toHaveClass("app-sidebar");
        expect(screen.getByRole("button", { name: "Sair" })).toHaveClass("text-[#a14d55]");
        expect(screen.getByRole("button", { name: "Sair" })).not.toHaveClass(
            "text-xs",
            "md:text-sm"
        );
        expect(screen.getByRole("button", { name: "Sair" }).querySelector("svg")).toHaveAttribute(
            "width",
            "17"
        );
    });

    it("uses shared sidebar typography tokens without changing navigation", () => {
        render(<AppSidebar activeSection="finance" noResidence={false} />);

        const navigation = screen.getByRole("navigation", { name: "Navegação principal" });
        const financeLink = screen.getByRole("link", { name: "Financeiro" });
        expect(financeLink.querySelector("span")).toHaveClass("app-sidebar-nav-label");
        expect(financeLink).not.toHaveClass("text-[10px]", "md:text-sm");
        expect(financeLink.querySelector("svg")).toHaveAttribute("width", "17");
        expect(screen.getByText("FullHouse")).toHaveClass("app-sidebar-brand-name");
        expect(screen.getByText("Nenhuma casa associada")).toHaveClass("app-sidebar-residence");
        expect(navigation.querySelectorAll("a")).toHaveLength(13);
    });

    it("marks Subgrupos as the active page", () => {
        render(<AppSidebar activeSection="subgroups" noResidence={false} />);

        expect(screen.getByRole("link", { name: "Subgrupos" })).toHaveAttribute(
            "aria-current",
            "page"
        );
    });

    it("marks Anúncios as the active page", () => {
        render(<AppSidebar activeSection="listings" noResidence={false} />);

        expect(screen.getByRole("link", { name: "Anúncios" })).toHaveAttribute(
            "aria-current",
            "page"
        );
    });

    it("shows personal tasks, home, room search, and settings when no residence is linked", () => {
        render(<AppSidebar activeSection="settings" noResidence />);

        expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
        expect(screen.getByRole("link", { name: "Quartos" })).toHaveAttribute("href", "/rooms");
        expect(screen.queryByRole("link", { name: "Anúncios" })).not.toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Tarefas" })).toHaveAttribute("href", "/tasks");
        expect(screen.getByRole("link", { name: "Configurações" })).toHaveAttribute(
            "aria-current",
            "page"
        );
        expect(screen.queryByRole("link", { name: "Financeiro" })).not.toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Subgrupos" })).not.toBeInTheDocument();
    });

    it("shows the selected residence name", () => {
        render(
            <AppSidebar activeSection="pantry" residenceName="Casa do Vale" noResidence={false} />
        );

        expect(screen.getByText("Casa do Vale")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Despensa" })).toHaveAttribute(
            "aria-current",
            "page"
        );
    });

    it("hides residence sections when the signed-in user has no residence", async () => {
        authState.user = { id: "user-1" };
        getResidences.mockResolvedValue([]);
        render(<AppSidebar activeSection="home" />);

        await waitFor(() => {
            expect(screen.getByRole("link", { name: "Quartos" })).toHaveAttribute("href", "/rooms");
            expect(screen.queryByRole("link", { name: "Financeiro" })).not.toBeInTheDocument();
            expect(screen.queryByRole("link", { name: "Anúncios" })).not.toBeInTheDocument();
        });
        expect(screen.getByRole("link", { name: "Configurações" })).toHaveAttribute(
            "href",
            "/settings"
        );
    });

    it("shows residence sections after confirming an active membership", async () => {
        authState.user = { id: "user-1" };
        getResidences.mockResolvedValue([{ id: "residence-1" }]);
        render(<AppSidebar activeSection="home" />);

        await waitFor(() =>
            expect(screen.getByRole("link", { name: "Financeiro" })).toHaveAttribute(
                "href",
                "/finance"
            )
        );
        expect(screen.queryByRole("link", { name: "Quartos" })).not.toBeInTheDocument();
    });

    it("refreshes residence navigation after an invitation is accepted", async () => {
        authState.user = { id: "user-1" };
        getResidences
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ id: "residence-1", name: "Casa Nova" }]);
        render(<AppSidebar activeSection="home" />);

        await waitFor(() =>
            expect(screen.queryByRole("link", { name: "Financeiro" })).not.toBeInTheDocument()
        );
        expect(screen.getByRole("link", { name: "Quartos" })).toHaveAttribute("href", "/rooms");
        window.dispatchEvent(new Event("fullhouse:residence-membership-changed"));

        expect(await screen.findByRole("link", { name: "Financeiro" })).toHaveAttribute(
            "href",
            "/finance"
        );
        expect(screen.queryByRole("link", { name: "Quartos" })).not.toBeInTheDocument();
        expect(screen.getByText("Casa Nova")).toBeInTheDocument();
    });
});

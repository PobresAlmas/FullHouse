import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { AppPageHeader } from "../AppPageHeader";
import { AppShellContext } from "../AppShellContext";

describe("AppPageHeader", () => {
    afterEach(() => {
        localStorage.removeItem("fullhouse.theme");
        document.documentElement.classList.remove("dark");
        document.documentElement.style.removeProperty("color-scheme");
        vi.unstubAllGlobals();
    });

    it("renders shared header actions with a residence selector slot", () => {
        const { container } = render(
            <ThemeProvider>
                <AppPageHeader
                    greetingName="Ana Silva"
                    residenceName="Casa do Vale"
                    residenceControl={<button type="button">Trocar residência</button>}
                />
            </ThemeProvider>
        );

        expect(
            screen.getByRole("heading", { name: /^(Bom dia|Boa tarde|Boa noite), Ana$/ })
        ).toBeInTheDocument();
        expect(screen.getByText("Casa do Vale")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Trocar residência" })).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Ativar tema escuro" }).querySelector("svg")
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Abrir configurações da conta" })).toHaveAttribute(
            "href",
            "/settings?section=account"
        );
        expect(screen.getByLabelText("Notificações").querySelector("svg")).toBeInTheDocument();
        const header = container.querySelector("header");
        expect(header).toHaveClass("md:fixed", "md:left-[220px]", "z-40");
        expect(container.querySelector("div[aria-hidden='true']")).toHaveClass("h-[72px]");
    });

    it.each([
        ["Ana Apelido Sobrenome", "Ana"],
        ["", "Morador"],
        ["   ", "Morador"],
    ])("greets %j using only the first available name", (greetingName, firstName) => {
        render(<AppPageHeader greetingName={greetingName} />);

        expect(
            screen.getByRole("heading", {
                name: new RegExp(`^(Bom dia|Boa tarde|Boa noite), ${firstName}$`),
            })
        ).toBeInTheDocument();
    });

    it("switches from the current system theme and persists subsequent toggles", () => {
        localStorage.setItem("fullhouse.theme", "system");
        vi.stubGlobal("matchMedia", () => ({
            matches: true,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }));
        render(
            <ThemeProvider>
                <AppShellContext.Provider value>
                    <AppPageHeader greetingName="Ana" global />
                </AppShellContext.Provider>
            </ThemeProvider>
        );

        expect(document.documentElement).toHaveClass("dark");
        fireEvent.click(screen.getByRole("button", { name: "Ativar tema claro" }));
        expect(document.documentElement).not.toHaveClass("dark");
        expect(localStorage.getItem("fullhouse.theme")).toBe("light");

        fireEvent.click(screen.getByRole("button", { name: "Ativar tema escuro" }));
        expect(document.documentElement).toHaveClass("dark");
        expect(localStorage.getItem("fullhouse.theme")).toBe("dark");
    });

    it("does not render a page-specific header inside the shared app shell", () => {
        render(
            <AppShellContext.Provider value>
                <AppPageHeader greetingName="Ana" />
            </AppShellContext.Provider>
        );

        expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    });
});

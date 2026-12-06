import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/script", () => ({
    default: ({
        id,
        src,
        strategy,
        onError,
    }: {
        id: string;
        src: string;
        strategy: string;
        onError: () => void;
    }) => (
        <button
            type="button"
            data-testid="external-script"
            data-id={id}
            data-src={src}
            data-strategy={strategy}
            onClick={onError}
        >
            Simular erro de carregamento
        </button>
    ),
}));
vi.mock("@/providers/TextSizeProvider", () => ({
    useOptionalTextSize: () => ({
        textSize: "DEFAULT",
        loading: false,
        saving: false,
        error: null,
        setTextSize: vi.fn(),
    }),
}));

import { VlibrasWidgetScript } from "../VlibrasWidgetScript";
import { HeaderTextSizeControl } from "@/features/accessibility/components/HeaderTextSizeControl";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ThemeContext } from "@/providers/ThemeProvider";

describe("VlibrasWidgetScript", () => {
    it("loads the official script after hydration", () => {
        render(<VlibrasWidgetScript />);

        const script = screen.getByTestId("external-script");
        expect(script).toHaveAttribute("data-id", "vlibras-widget-loader");
        expect(script).toHaveAttribute(
            "data-src",
            "https://vlibras.gov.br/app/vlibras-plugin.js"
        );
        expect(script).toHaveAttribute("data-strategy", "afterInteractive");
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("reports script failure accessibly without throwing a page error", () => {
        render(<VlibrasWidgetScript />);

        fireEvent.click(screen.getByRole("button", { name: "Simular erro de carregamento" }));

        expect(screen.getByRole("status")).toHaveTextContent(
            "O recurso de tradução para Libras está indisponível no momento."
        );
    });

    it("keeps the Aa and theme controls usable beside the widget loader", async () => {
        const user = userEvent.setup();
        const setTheme = vi.fn();

        render(
            <>
                <VlibrasWidgetScript />
                <ThemeContext.Provider
                    value={{ theme: "light", resolvedTheme: "light", setTheme }}
                >
                    <ThemeToggle />
                </ThemeContext.Provider>
                <HeaderTextSizeControl />
            </>
        );

        await user.click(screen.getByRole("button", { name: "Tamanho do texto" }));
        expect(screen.getByRole("dialog", { name: "Tamanho do texto" })).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Ativar tema escuro" }));
        expect(setTheme).toHaveBeenCalledWith("dark");
    });
});

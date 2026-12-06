import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "@/providers/AuthProvider";
import { TextSizeProvider } from "@/providers/TextSizeProvider";
import { HeaderTextSizeControl } from "../HeaderTextSizeControl";

const { getTextSizePreference, updateTextSizePreference } = vi.hoisted(() => ({
    getTextSizePreference: vi.fn(),
    updateTextSizePreference: vi.fn(),
}));
vi.mock("@/features/accessibility/api/text-size.api", () => ({
    getTextSizePreference,
    updateTextSizePreference,
}));

function setup() {
    return render(
        <AuthContext.Provider
            value={{
                user: { id: "user-1", email: "user@example.com" },
                loading: false,
                logout: vi.fn(),
                refreshUser: vi.fn(),
            }}
        >
            <TextSizeProvider>
                <HeaderTextSizeControl />
            </TextSizeProvider>
        </AuthContext.Provider>
    );
}

describe("HeaderTextSizeControl", () => {
    beforeEach(() => {
        localStorage.clear();
        getTextSizePreference.mockResolvedValue("DEFAULT");
        updateTextSizePreference.mockImplementation(async (value) => value);
    });

    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    it("opens a preview popover and closes it with Escape while restoring focus", async () => {
        const user = userEvent.setup();
        setup();
        const trigger = screen.getByRole("button", { name: "Tamanho do texto" });
        await user.click(trigger);
        expect(screen.getByRole("dialog", { name: "Tamanho do texto" })).toBeInTheDocument();
        expect(screen.getByText("Suas tarefas da casa")).toBeInTheDocument();
        await user.keyboard("{Escape}");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
    });

    it("updates the shared preference from a radio option and closes outside", async () => {
        const user = userEvent.setup();
        setup();
        await user.click(screen.getByRole("button", { name: "Tamanho do texto" }));
        const large = screen.getByRole("radio", { name: "Grande" });
        await user.click(large);
        expect(large).toBeChecked();
        await waitFor(() => expect(updateTextSizePreference).toHaveBeenCalledWith("LARGE"));
        fireEvent.pointerDown(document.body);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("allows a keyboard user to move between native radio choices", async () => {
        const user = userEvent.setup();
        setup();
        await user.click(screen.getByRole("button", { name: "Tamanho do texto" }));
        const defaultSize = screen.getByRole("radio", { name: "Padrão" });
        defaultSize.focus();
        await user.keyboard("{ArrowRight}");
        expect(screen.getByRole("radio", { name: "Grande" })).toBeChecked();
        await waitFor(() => expect(updateTextSizePreference).toHaveBeenCalledWith("LARGE"));
    });

    it("closes when the trigger is activated again", async () => {
        const user = userEvent.setup();
        setup();
        const trigger = screen.getByRole("button", { name: "Tamanho do texto" });
        await user.click(trigger);
        await user.click(trigger);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});

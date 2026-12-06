import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../AuthProvider";
import { TextSizeProvider, useTextSize } from "../TextSizeProvider";

const { getTextSizePreference, updateTextSizePreference } = vi.hoisted(() => ({
    getTextSizePreference: vi.fn(),
    updateTextSizePreference: vi.fn(),
}));
vi.mock("@/features/accessibility/api/text-size.api", () => ({
    getTextSizePreference,
    updateTextSizePreference,
}));

function Consumer() {
    const { textSize, loading, saving, error, setTextSize } = useTextSize();
    return (
        <div>
            <output>{textSize}</output>
            <output>{loading ? "loading" : "ready"}</output>
            <output>{saving ? "saving" : "idle"}</output>
            {error && <p role="alert">{error}</p>}
            <button onClick={() => void setTextSize("LARGE")}>Large</button>
            <button onClick={() => void setTextSize("EXTRA_LARGE")}>Extra large</button>
        </div>
    );
}

function renderForUser(userId: string | null, rerender?: ReturnType<typeof render>["rerender"]) {
    const ui = (
        <AuthContext.Provider
            value={{
                user: userId ? { id: userId, email: `${userId}@example.com` } : null,
                loading: false,
                logout: vi.fn(),
                refreshUser: vi.fn(),
            }}
        >
            <TextSizeProvider>
                <Consumer />
            </TextSizeProvider>
        </AuthContext.Provider>
    );
    if (rerender) rerender(ui);
    else render(ui);
}

describe("TextSizeProvider", () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.dataset.textSize = "";
        document.documentElement.style.removeProperty("--text-scale");
        getTextSizePreference.mockResolvedValue("DEFAULT");
        updateTextSizePreference.mockImplementation(async (value) => value);
    });

    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    it("uses DEFAULT while loading and then restores the server value", async () => {
        let resolvePreference!: (value: "LARGE") => void;
        getTextSizePreference.mockReturnValue(
            new Promise((resolve) => {
                resolvePreference = resolve;
            })
        );
        renderForUser("user-a");
        expect(screen.getByText("DEFAULT")).toBeInTheDocument();
        expect(document.documentElement.dataset.textSize).toBe("DEFAULT");
        resolvePreference("LARGE");
        expect(await screen.findByText("LARGE")).toBeInTheDocument();
        expect(document.documentElement.dataset.textSize).toBe("LARGE");
        expect(document.documentElement.style.getPropertyValue("--text-scale")).toBe("1.125");
        expect(localStorage.getItem("fullhouse.text-size.user-a")).toBe("LARGE");
    });

    it("uses a user-scoped cached size before reconciling with the server", async () => {
        localStorage.setItem("fullhouse.text-size.user-a", "EXTRA_LARGE");
        getTextSizePreference.mockReturnValue(new Promise(() => undefined));
        renderForUser("user-a");
        expect(await screen.findByText("EXTRA_LARGE")).toBeInTheDocument();
        expect(document.documentElement.dataset.textSize).toBe("EXTRA_LARGE");
        expect(document.documentElement.style.getPropertyValue("--text-scale")).toBe("1.25");
    });

    it("loads an independent cache when the authenticated account changes", async () => {
        localStorage.setItem("fullhouse.text-size.user-a", "LARGE");
        localStorage.setItem("fullhouse.text-size.user-b", "EXTRA_LARGE");
        getTextSizePreference.mockReturnValue(new Promise(() => undefined));
        const { rerender } = render(<></>);
        renderForUser("user-a", rerender);
        expect(await screen.findByText("LARGE")).toBeInTheDocument();
        renderForUser("user-b", rerender);
        expect(await screen.findByText("EXTRA_LARGE")).toBeInTheDocument();
    });

    it("updates optimistically and persists the selected value", async () => {
        renderForUser("user-a");
        await screen.findByText("DEFAULT");
        fireEvent.click(screen.getByRole("button", { name: "Large" }));
        expect(screen.getByText("LARGE")).toBeInTheDocument();
        await waitFor(() => expect(updateTextSizePreference).toHaveBeenCalledWith("LARGE"));
        await waitFor(() => expect(localStorage.getItem("fullhouse.text-size.user-a")).toBe("LARGE"));
    });

    it("does not send duplicate saves while a preference update is pending", async () => {
        let resolveSave!: (value: "LARGE") => void;
        updateTextSizePreference.mockReturnValue(
            new Promise((resolve) => {
                resolveSave = resolve;
            })
        );
        renderForUser("user-a");
        await screen.findByText("DEFAULT");
        const button = screen.getByRole("button", { name: "Large" });
        fireEvent.click(button);
        fireEvent.click(button);
        expect(updateTextSizePreference).toHaveBeenCalledTimes(1);
        resolveSave("LARGE");
    });

    it("restores the last saved value and reports a failed save", async () => {
        updateTextSizePreference.mockRejectedValue(new Error("offline"));
        renderForUser("user-a");
        await screen.findByText("DEFAULT");
        fireEvent.click(screen.getByRole("button", { name: "Extra large" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("preferência anterior foi restaurada");
        expect(screen.getByText("DEFAULT")).toBeInTheDocument();
        expect(document.documentElement.dataset.textSize).toBe("DEFAULT");
    });
});

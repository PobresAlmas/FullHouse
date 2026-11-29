"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    useSyncExternalStore,
} from "react";

type ResolvedTheme = "light" | "dark";
export type ThemePreference = ResolvedTheme | "system";
type ThemeContextValue = {
    theme: ThemePreference;
    resolvedTheme: ResolvedTheme;
    setTheme: (theme: ThemePreference) => void;
};
export const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "fullhouse.theme";
const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

function subscribeToSystemTheme(onChange: () => void) {
    const media = window.matchMedia?.(SYSTEM_THEME_QUERY);
    media?.addEventListener("change", onChange);
    return () => media?.removeEventListener("change", onChange);
}

function getSystemTheme(): ResolvedTheme {
    return window.matchMedia?.(SYSTEM_THEME_QUERY).matches ? "dark" : "light";
}

const getLightTheme = () => "light" as const;
const subscribeToExplicitTheme = () => () => {};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeState] = useState<ThemePreference>("light");
    const systemTheme = useSyncExternalStore(
        theme === "system" ? subscribeToSystemTheme : subscribeToExplicitTheme,
        theme === "system" ? getSystemTheme : getLightTheme,
        getLightTheme
    );
    const resolvedTheme = theme === "system" ? systemTheme : theme;

    useEffect(() => {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        // Restore the persisted choice after mount so the provider remains SSR-safe.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (stored === "light" || stored === "dark" || stored === "system") setThemeState(stored);
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
        document.documentElement.style.colorScheme = resolvedTheme;
    }, [resolvedTheme]);

    const setTheme = useCallback((next: ThemePreference) => {
        window.localStorage.setItem(STORAGE_KEY, next);
        setThemeState(next);
    }, []);

    return (
        <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const value = useContext(ThemeContext);
    if (!value) throw new Error("useTheme deve ser usado dentro de ThemeProvider.");
    return value;
}

"use client";

import { Moon, Sun } from "lucide-react";
import { useContext } from "react";
import { ThemeContext } from "@/providers/ThemeProvider";

export function ThemeToggle() {
    const theme = useContext(ThemeContext);
    if (!theme) return null;

    const nextTheme = theme.resolvedTheme === "dark" ? "light" : "dark";
    const label = nextTheme === "light" ? "Ativar tema claro" : "Ativar tema escuro";
    const Icon = nextTheme === "light" ? Sun : Moon;

    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            onClick={() => theme.setTheme(nextTheme)}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
            <Icon size={19} aria-hidden="true" />
        </button>
    );
}

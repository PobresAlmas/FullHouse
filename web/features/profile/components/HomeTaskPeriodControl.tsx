"use client";

import type { HomeTaskPeriod } from "@/features/profile/api/home-task-period.api";
import type { KeyboardEvent } from "react";

const options: { value: HomeTaskPeriod; label: string }[] = [
    { value: "DAY", label: "Hoje" },
    { value: "WEEK", label: "Esta semana" },
    { value: "MONTH", label: "Este mês" },
];

export function HomeTaskPeriodControl({
    value,
    onChange,
    disabled = false,
    compact = false,
}: {
    value: HomeTaskPeriod;
    onChange: (value: HomeTaskPeriod) => void;
    disabled?: boolean;
    compact?: boolean;
}) {
    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const index = options.findIndex((option) => option.value === value);
        const nextIndex =
            event.key === "ArrowRight" || event.key === "ArrowDown"
                ? (index + 1) % options.length
                : event.key === "ArrowLeft" || event.key === "ArrowUp"
                  ? (index - 1 + options.length) % options.length
                  : -1;
        if (nextIndex < 0) return;
        event.preventDefault();
        const next = options[nextIndex];
        onChange(next.value);
        event.currentTarget
            .querySelector<HTMLButtonElement>(`[data-period="${next.value}"]`)
            ?.focus();
    }

    return (
        <div
            className={`min-w-0 gap-2 ${compact ? "flex flex-wrap justify-end" : "grid grid-cols-1 sm:grid-cols-3"}`}
            role="radiogroup"
            aria-label="Período das tarefas na Home"
            onKeyDown={handleKeyDown}
        >
            {options.map((option) => (
                <button
                    key={option.value}
                    data-period={option.value}
                    type="button"
                    role="radio"
                    aria-checked={value === option.value}
                    tabIndex={value === option.value ? 0 : -1}
                    disabled={disabled}
                    onClick={() => onChange(option.value)}
                    className={`flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e812f] disabled:cursor-wait disabled:opacity-60 ${compact ? "min-h-9" : "w-full sm:min-h-12 sm:justify-start sm:px-4 sm:text-sm"} ${value === option.value ? "border-[#4e812f] bg-[#edf5e9] text-[#4e812f]" : "border-[#d8d1da] bg-transparent text-[#77717c] hover:border-[#8d8791]"}`}
                >
                    {!compact && (
                        <span
                            aria-hidden="true"
                            className={`grid size-4 shrink-0 place-items-center rounded-full border ${value === option.value ? "border-[#4e812f]" : "border-[#88818d]"}`}
                        >
                            {value === option.value && (
                                <span className="size-2 rounded-full bg-[#4e812f]" />
                            )}
                        </span>
                    )}
                    {option.label}
                </button>
            ))}
        </div>
    );
}

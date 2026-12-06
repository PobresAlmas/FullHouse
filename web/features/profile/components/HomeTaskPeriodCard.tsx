"use client";

import type { HomeTaskPeriod } from "@/features/profile/api/home-task-period.api";
import type { SVGProps } from "react";
import { HomeTaskPeriodControl } from "./HomeTaskPeriodControl";

export function HomeTaskPeriodCard({
    value,
    loading,
    saving,
    error,
    onChange,
}: {
    value: HomeTaskPeriod | null;
    loading: boolean;
    saving: boolean;
    error: string;
    onChange: (period: HomeTaskPeriod) => void;
}) {
    return (
        <section className="rounded-xl border border-[#dfd6e3] bg-[#fffaff] p-5">
            <header className="-mx-5 -mt-5 mb-3 flex items-center gap-3 border-b border-[#e5dce8] px-5 py-3">
                <HomeIcon className="size-6 text-[#4e812f]" aria-hidden="true" />
                <h2 className="text-base font-bold">Personalização da Home</h2>
            </header>
            <p className="mb-2 text-sm font-semibold">Período das tarefas na Home</p>
            {loading || !value ? (
                <p className="py-2 text-sm text-[#77717c]">Carregando preferência…</p>
            ) : (
                <HomeTaskPeriodControl value={value} onChange={onChange} disabled={saving} />
            )}
            {error && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                    {error}
                </p>
            )}
        </section>
    );
}

function HomeIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className={className}
            {...props}
        >
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"
            />
        </svg>
    );
}

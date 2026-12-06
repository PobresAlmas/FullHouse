"use client";

import Link from "next/link";
import Image from "next/image";
import { useContext, useEffect, useState } from "react";
import {
    BarChart3,
    CheckSquare,
    DollarSign,
    House,
    Package,
    PawPrint,
    ShoppingBasket,
    UsersRound,
    BedDouble,
    Settings,
    MessageCircle,
    ScrollText,
    CalendarDays,
    LogOut,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
    getResidences,
    RESIDENCE_MEMBERSHIP_CHANGED_EVENT,
} from "@/features/residences/api/residences.api";
import { AppShellContext } from "./AppShellContext";

export type AppSection =
    | "home"
    | "tasks"
    | "finance"
    | "subgroups"
    | "insights"
    | "pantry"
    | "shopping-list"
    | "pets"
    | "settings"
    | "profile"
    | "chat"
    | "rules"
    | "rooms"
    | "listings"
    | "meetings";

const sections: { id: AppSection; label: string; href: string; icon: typeof House }[] = [
    { id: "home", label: "Home", href: "/", icon: House },
    { id: "tasks", label: "Tarefas", href: "/tasks", icon: CheckSquare },
    { id: "finance", label: "Financeiro", href: "/finance", icon: DollarSign },
    { id: "subgroups", label: "Subgrupos", href: "/subgroups", icon: UsersRound },
    { id: "insights", label: "Insights", href: "/finance/insights", icon: BarChart3 },
    { id: "pantry", label: "Despensa", href: "/pantry", icon: Package },
    {
        id: "shopping-list",
        label: "Lista de compras",
        href: "/shopping-list",
        icon: ShoppingBasket,
    },
    { id: "pets", label: "Pets", href: "/pets", icon: PawPrint },
    { id: "chat", label: "Chat da casa", href: "/chat", icon: MessageCircle },
    { id: "rules", label: "Regras", href: "/rules", icon: ScrollText },
    { id: "meetings", label: "Reuniões", href: "/meetings", icon: CalendarDays },
    { id: "listings", label: "Anúncios", href: "/listings", icon: BedDouble },
    { id: "rooms", label: "Quartos", href: "/rooms", icon: BedDouble },
    { id: "settings", label: "Configurações", href: "/settings", icon: Settings },
];
const implementedSections: AppSection[] = [
    "home",
    "tasks",
    "finance",
    "subgroups",
    "insights",
    "pantry",
    "shopping-list",
    "pets",
    "chat",
    "rules",
    "meetings",
    "listings",
    "rooms",
    "settings",
];

export function AppSidebar({
    activeSection,
    residenceName,
    noResidence,
    global = false,
}: {
    activeSection: AppSection;
    residenceName?: string | null;
    noResidence?: boolean;
    global?: boolean;
}) {
    const insideShell = useContext(AppShellContext);
    const { user, loading: authLoading, logout } = useAuth();
    const userId = user?.id;
    const [membership, setMembership] = useState<{
        userId: string;
        hasResidence: boolean;
        residenceName?: string;
    } | null>(null);
    const [membershipError, setMembershipError] = useState<{
        userId: string;
        message: string;
    } | null>(null);

    useEffect(() => {
        if (global || insideShell || noResidence !== undefined || authLoading || !userId) return;
        let active = true;
        let latestRequest = 0;
        const refreshMembership = async () => {
            const request = ++latestRequest;
            try {
                const residences = await getResidences();
                if (!active || request !== latestRequest) return;
                setMembership({
                    userId,
                    hasResidence: residences.length > 0,
                    residenceName: residences[0]?.name ?? undefined,
                });
                setMembershipError(null);
            } catch (cause: unknown) {
                if (!active || request !== latestRequest) return;
                const message =
                    typeof cause === "object" && cause && "message" in cause
                        ? String(cause.message)
                        : "Não foi possível verificar sua residência.";
                setMembershipError({ userId, message });
            }
        };
        void refreshMembership();
        window.addEventListener(RESIDENCE_MEMBERSHIP_CHANGED_EVENT, refreshMembership);
        return () => {
            active = false;
            window.removeEventListener(RESIDENCE_MEMBERSHIP_CHANGED_EVENT, refreshMembership);
        };
    }, [authLoading, global, insideShell, noResidence, userId]);

    const hasNoResidence =
        noResidence ??
        (authLoading ||
            !userId ||
            membership?.userId !== userId ||
            !membership.hasResidence ||
            membershipError?.userId === userId);
    const displayedResidenceName =
        residenceName ??
        (membership && membership.userId === userId ? membership.residenceName : undefined);

    if (insideShell && !global) return null;

    return (
        <aside className="app-sidebar flex shrink-0 flex-col border-b border-[#d9d0dc] bg-[#f8f4fa] px-3 py-3 md:sticky md:top-0 md:h-screen md:min-h-0 md:w-[220px] md:self-start md:overflow-y-auto md:border-b-0 md:border-r md:px-4 md:py-5">
            <Link
                href="/"
                aria-label="FullHouse, ir para a página inicial"
                className="mb-3 flex cursor-pointer items-center gap-3 rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e812f] md:mb-7"
            >
                <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#234a1b]">
                    <Image
                        src="/logo.png"
                        alt="Logo FullHouse"
                        width={40}
                        height={40}
                        className="size-full object-contain"
                    />
                </span>
                <span>
                    <span className="app-sidebar-brand-name block font-bold leading-tight">
                        FullHouse
                    </span>
                    <span className="app-sidebar-residence block text-[#625c66]">
                        {displayedResidenceName
                            ? displayedResidenceName.toLocaleLowerCase("pt-BR").startsWith("casa ")
                                ? displayedResidenceName
                                : `Casa ${displayedResidenceName}`
                            : "Nenhuma casa associada"}
                    </span>
                </span>
            </Link>

            <nav
                aria-label="Navegação principal"
                className="app-nav grid grid-cols-4 gap-1 md:grid-cols-1"
            >
                {(hasNoResidence
                    ? sections.filter(
                          ({ id }) =>
                              id === "home" || id === "tasks" || id === "rooms" || id === "settings"
                      )
                    : sections.filter(({ id }) => id !== "rooms")
                ).map(({ id, label, href, icon: Icon }) => {
                    const active = id === activeSection;
                    const implemented = implementedSections.includes(id);
                    const className = `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center leading-tight md:min-h-12 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-left ${
                        implemented
                            ? active
                                ? "app-nav-active bg-white font-semibold text-[#4e812f]"
                                : "text-[#514c56] transition hover:bg-white/70"
                            : "cursor-not-allowed text-[#9a949e]"
                    }`;
                    return implemented ? (
                        <Link
                            key={id}
                            href={href}
                            aria-current={active ? "page" : undefined}
                            className={className}
                        >
                            <Icon size={17} />
                            <span className="app-sidebar-nav-label min-w-0 break-words">
                                {label}
                            </span>
                        </Link>
                    ) : (
                        <span key={id} aria-disabled="true" className={className}>
                            <Icon size={17} />
                            <span className="app-sidebar-nav-label min-w-0 break-words">
                                {label}
                            </span>
                        </span>
                    );
                })}
            </nav>
            <button
                type="button"
                onClick={() => void logout()}
                className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-3 rounded-xl px-3 text-[#a14d55] transition-colors hover:bg-[#f8e9eb] hover:text-[#8e3540] md:mt-auto md:justify-start"
            >
                <LogOut size={17} />
                <span className="app-sidebar-logout-label">Sair</span>
            </button>
            {membershipError && membershipError.userId === userId && (
                <p role="alert" className="app-sidebar-error mt-2 px-2 text-red-700">
                    {membershipError.message}
                </p>
            )}
        </aside>
    );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { isValidElement } from "react";
import { usePathname } from "next/navigation";
import { AppPageHeader } from "./AppPageHeader";
import { AppSidebar, type AppSection } from "./AppSidebar";
import { ResidenceScopeControl } from "./ResidenceScopeControl";
import { AppShellContext } from "./AppShellContext";
import { AppHeaderControlContext, type AppHeaderPageState } from "./AppHeaderControlContext";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
    getResidences,
    RESIDENCE_MEMBERSHIP_CHANGED_EVENT,
    type Residence,
} from "@/features/residences/api/residences.api";

const routes: [string, AppSection, string][] = [
    ["/tasks", "tasks", "Tarefas da casa"],
    ["/finance/insights", "insights", "Compare cotas, pagamentos e atrasos da casa."],
    ["/subgroups", "subgroups", "Gerencie os grupos de despesas compartilhadas da casa."],
    ["/finance", "finance", "Organize as finanças da casa e pessoais."],
    ["/pantry", "pantry", "Organize os itens, categorias e validades da casa."],
    ["/shopping-list", "shopping-list", "Listas de compras pessoais e da casa"],
    ["/pets", "pets", "Cuidados e informações dos pets da casa."],
    ["/chat", "chat", "Converse com os moradores da residência."],
    ["/rules", "rules", "Regras da residência"],
    ["/meetings", "meetings", "Reuniões da casa"],
    ["/listings", "listings", "Gerencie os quartos anunciados nesta residência."],
    ["/rooms", "rooms", "Quartos disponíveis"],
    ["/settings", "settings", "Configurações da conta e da casa"],
];

function routeInfo(pathname: string): { section: AppSection; subtitle?: string } {
    const match = routes.find(
        ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    return match
        ? { section: match[1], subtitle: match[2] }
        : { section: "home", subtitle: "Seu espaço para organizar a vida em casa." };
}

function sameHeaderNode(left: ReactNode, right: ReactNode): boolean {
    if (Object.is(left, right)) return true;
    if (Array.isArray(left) && Array.isArray(right)) {
        return (
            left.length === right.length &&
            left.every((item, index) => sameHeaderNode(item, right[index]))
        );
    }
    if (!isValidElement(left) || !isValidElement(right)) return false;
    if (left.type !== right.type || left.key !== right.key) return false;
    const leftProps = left.props as Record<string, unknown>;
    const rightProps = right.props as Record<string, unknown>;
    const keys = new Set([...Object.keys(leftProps), ...Object.keys(rightProps)]);
    for (const key of keys) {
        if (key === "children") {
            if (!sameHeaderNode(leftProps.children as ReactNode, rightProps.children as ReactNode))
                return false;
        } else if (typeof leftProps[key] === "function" && typeof rightProps[key] === "function") {
            continue;
        } else if (!Object.is(leftProps[key], rightProps[key])) {
            return false;
        }
    }
    return true;
}

export function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { user } = useAuth();
    const [residences, setResidences] = useState<Residence[]>([]);
    const [residencesLoaded, setResidencesLoaded] = useState(false);
    const [pageControl, setPageControl] = useState<ReactNode | null>(null);
    const [pageState, setPageState] = useState<AppHeaderPageState | null>(null);
    const { section, subtitle } = routeInfo(pathname);
    const residence = residences[0];
    const needsScopeControl = section === "home" || section === "tasks" || section === "pantry";

    useEffect(() => {
        let active = true;
        let latestRequest = 0;
        async function refreshResidences() {
            const request = ++latestRequest;
            try {
                const items = await getResidences();
                if (active && request === latestRequest) setResidences(items);
            } catch {
                // Keep the last known residence if a refresh fails.
            } finally {
                if (active && request === latestRequest) setResidencesLoaded(true);
            }
        }
        void refreshResidences();
        window.addEventListener(RESIDENCE_MEMBERSHIP_CHANGED_EVENT, refreshResidences);
        return () => {
            active = false;
            window.removeEventListener(RESIDENCE_MEMBERSHIP_CHANGED_EVENT, refreshResidences);
        };
    }, []);

    const noResidence = residencesLoaded ? residences.length === 0 : undefined;
    const greetingName = user?.name?.trim() || user?.nickname?.trim() || user?.email || "Morador";
    const registerControl = useCallback((control: ReactNode | null) => {
        setPageControl((current) => (sameHeaderNode(current, control) ? current : control));
    }, []);
    const registerPageState = useCallback(
        (state: AppHeaderPageState | null) =>
            setPageState((current) =>
                current?.residenceName === state?.residenceName &&
                current?.residencePending === state?.residencePending &&
                sameHeaderNode(current?.subtitle, state?.subtitle)
                    ? current
                    : state
            ),
        []
    );
    const headerControlContext = useMemo(
        () => ({ registerControl, registerPageState }),
        [registerControl, registerPageState]
    );

    return (
        <AppShellContext.Provider value={false}>
            <div className="min-h-screen bg-[#f6f3f7] md:flex">
                <AppSidebar
                    global
                    activeSection={section}
                    residenceName={residence?.name}
                    noResidence={noResidence}
                />
                <div className="min-w-0 flex-1">
                    <AppPageHeader
                        global
                        greetingName={greetingName}
                        profileName={user?.nickname?.trim() || greetingName}
                        profilePhoto={user?.photo}
                        profileBackgroundColor={user?.avatarBackgroundColor}
                        residenceName={
                            pageState && !pageState.residencePending
                                ? pageState.residenceName
                                : (pageState?.residenceName ?? residence?.name)
                        }
                        subtitle={pageState?.subtitle ?? subtitle}
                        residenceControl={
                            pageControl ??
                            (needsScopeControl && pageState?.residencePending && residence ? (
                                <ResidenceScopeControl
                                    label="Contexto da tela"
                                    personal={false}
                                    residences={residences}
                                    residenceId={residence.id}
                                    disabled
                                />
                            ) : null)
                        }
                    />
                    <AppShellContext.Provider value>
                        <AppHeaderControlContext.Provider value={headerControlContext}>
                            {children}
                        </AppHeaderControlContext.Provider>
                    </AppShellContext.Provider>
                </div>
            </div>
        </AppShellContext.Provider>
    );
}

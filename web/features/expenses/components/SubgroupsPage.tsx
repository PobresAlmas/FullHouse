"use client";

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, ReactNode } from "react";
import {
    ChevronRight,
    House,
    Pencil,
    Plus,
    ReceiptText,
    Trash2,
    UsersRound,
    X,
} from "lucide-react";
import { AppPageHeader } from "@/components/layout/AppPageHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { LoadingPlaceholder } from "@/components/ui/loading-placeholder";
import { SystemSelect } from "@/components/ui/system-select";
import {
    createExpense,
    createExpenseSubgroup,
    deleteExpenseSubgroup,
    getExpenseHomeMembers,
    getExpenseHomes,
    getExpenses,
    getAllExpenseSubgroups,
    updateExpenseSubgroup,
} from "@/features/expenses/api/expenses.api";
import type {
    CreateExpenseInput,
    Expense,
    ExpenseHome,
    ExpenseHomeMember,
    ExpenseSubgroup,
} from "@/features/expenses/api/expenses.api";
import { SubgroupModal } from "@/features/expenses/components/SubgroupModal";
import { formatCurrency, getErrorMessage } from "@/features/expenses/lib/finance-format";
import { getResidences } from "@/features/residences/api/residences.api";
import type { Residence } from "@/features/residences/api/residences.api";
import { canCreateOrEditResidenceContent } from "@/features/residences/permissions";
import { AuthContext } from "@/providers/AuthProvider";

type DialogState =
    | { type: "member-remove"; member: ExpenseHomeMember }
    | { type: "subgroup-delete" }
    | null;

type SubgroupExpenseDraft = Pick<
    CreateExpenseInput,
    "description" | "amount" | "date" | "paymentDate" | "paymentStatus" | "allocations" | "recurrence"
>;

function currencyTotal(expenses: Expense[]) {
    return expenses.reduce((sum, expense) => {
        const amount = Number((expense.totalAmount ?? expense.amount).replace(",", "."));
        return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0);
}

function initials(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toLocaleUpperCase("pt-BR"))
        .join("");
}

function canEditResidence(residence: Residence | undefined) {
    return canCreateOrEditResidenceContent(
        residence?.membership?.role,
        residence?.creationEditPolicy,
        residence?.membership?.canEditContent
    );
}

function ConfirmationDialog({
    title,
    children,
    busy,
    onClose,
    onConfirm,
}: {
    title: string;
    children: ReactNode;
    busy: boolean;
    onClose: () => void;
    onConfirm: () => void;
}) {
    const confirmRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        confirmRef.current?.focus();
    }, []);

    function trapFocus(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key !== "Tab") return;
        const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 grid place-items-center bg-[#17131a]/50 p-4"
            onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}
            onKeyDown={(event) => {
                trapFocus(event);
                if (event.key === "Escape" && !busy) onClose();
            }}
        >
            <section
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="subgroup-confirm-title"
                className="w-full max-w-[420px] rounded-2xl border border-[#e2dbe5] bg-[#fffaff] p-6 shadow-xl"
            >
                <header className="mb-4 flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <span className="grid size-12 place-items-center rounded-xl bg-red-100 text-red-700">
                            <Trash2 size={23} aria-hidden="true" />
                        </span>
                        <h2 id="subgroup-confirm-title" className="text-lg font-bold">
                            {title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        aria-label="Fechar"
                        disabled={busy}
                        onClick={onClose}
                        className="rounded-md p-1 text-[#625c66] hover:bg-[#f1edf3] focus-visible:outline-2 focus-visible:outline-[#4e812f] disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </header>
                <div className="text-sm leading-6 text-[#514c56]">{children}</div>
                <footer className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onClose}
                        className="min-h-10 rounded-lg border border-[#d8d0dc] px-4 text-sm font-medium hover:bg-[#f5f2f6] focus-visible:outline-2 focus-visible:outline-[#4e812f] disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        ref={confirmRef}
                        type="button"
                        disabled={busy}
                        onClick={onConfirm}
                        className="min-h-10 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50"
                    >
                        {busy ? "Removendo…" : "Remover"}
                    </button>
                </footer>
            </section>
        </div>
    );
}

export default function SubgroupsPage() {
    const auth = useContext(AuthContext);
    const greetingName = auth?.user?.name?.trim() || auth?.user?.email || "Morador";
    const [homes, setHomes] = useState<ExpenseHome[]>([]);
    const [residences, setResidences] = useState<Residence[]>([]);
    const [groups, setGroups] = useState<ExpenseSubgroup[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [homeMembers, setHomeMembers] = useState<ExpenseHomeMember[]>([]);
    const [homeId, setHomeId] = useState("");
    const [selectedGroupId, setSelectedGroupId] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadingMembers, setLoadingMembers] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [dialog, setDialog] = useState<DialogState>(null);
    const [dialogError, setDialogError] = useState("");
    const [memberPickerOpen, setMemberPickerOpen] = useState(false);
    const [memberToAdd, setMemberToAdd] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<ExpenseSubgroup | null>(null);
    const [formName, setFormName] = useState("");
    const [formMemberIds, setFormMemberIds] = useState<string[]>([]);
    const [formMembers, setFormMembers] = useState<ExpenseHomeMember[]>([]);
    const [formError, setFormError] = useState("");
    const [formLoadingMembers, setFormLoadingMembers] = useState(false);
    const [draftExpenses, setDraftExpenses] = useState<SubgroupExpenseDraft[]>([]);
    const returnFocusRef = useRef<HTMLElement | null>(null);

    const refreshData = useCallback(async () => {
        const [availableHomes, availableResidences, allGroups, allExpenses] = await Promise.all([
            getExpenseHomes(),
            getResidences(),
            getAllExpenseSubgroups(),
            getExpenses("HOME"),
        ]);
        setHomes(availableHomes);
        setResidences(availableResidences);
        setGroups(allGroups);
        setExpenses(allExpenses.filter((expense) => expense.scope !== "PERSONAL"));
        setHomeId((current) => current || availableHomes[0]?.id || "");
        return { availableHomes, allGroups };
    }, []);

    useEffect(() => {
        let active = true;
        queueMicrotask(() => {
            void refreshData()
                .then(({ allGroups, availableHomes }) => {
                    if (active) {
                        const firstHomeId = availableHomes[0]?.id;
                        setSelectedGroupId(
                            allGroups.find((group) => group.homeId === firstHomeId)?.id ?? ""
                        );
                    }
                })
                .catch((loadError: unknown) => {
                    if (active) setError(getErrorMessage(loadError));
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        });
        return () => {
            active = false;
        };
    }, [refreshData]);

    const home = homes.find((item) => item.id === homeId);
    const residence = residences.find((item) => item.id === homeId);
    const visibleGroups = useMemo(
        () => groups.filter((group) => group.homeId === homeId),
        [groups, homeId]
    );
    const currentGroup = visibleGroups.find((group) => group.id === selectedGroupId) ?? null;
    const homeExpenses = useMemo(
        () => expenses.filter((expense) => expense.homeId === homeId),
        [expenses, homeId]
    );
    const linkedExpenses = useMemo(
        () =>
            currentGroup
                ? homeExpenses.filter((expense) => expense.subgroup?.id === currentGroup.id)
                : [],
        [currentGroup, homeExpenses]
    );
    const participantCount = useMemo(
        () => new Set(visibleGroups.flatMap((group) => group.memberIds ?? [])).size,
        [visibleGroups]
    );
    const linkedExpenseCount = useMemo(
        () =>
            new Set(
                homeExpenses
                    .filter((expense) => expense.subgroup && visibleGroups.some((group) => group.id === expense.subgroup?.id))
                    .map((expense) => expense.id)
            ).size,
        [homeExpenses, visibleGroups]
    );
    const canCreate = canEditResidence(residence);
    const canManageCurrent = Boolean(currentGroup?.canEdit && canCreate);
    const availableMembers = useMemo(
        () =>
            homeMembers.filter(
                (member) => !currentGroup?.memberIds?.includes(member.id)
            ),
        [currentGroup, homeMembers]
    );
    const groupMetrics = useMemo(
        () =>
            new Map(
                visibleGroups.map((group) => {
                    const groupExpenses = homeExpenses.filter(
                        (expense) => expense.subgroup?.id === group.id
                    );
                    return [
                        group.id,
                        { count: groupExpenses.length, total: currencyTotal(groupExpenses) },
                    ] as const;
                })
            ),
        [homeExpenses, visibleGroups]
    );

    async function loadMembers(targetHomeId: string, forForm = false) {
        if (forForm) setFormLoadingMembers(true);
        else setLoadingMembers(true);
        try {
            const members = await getExpenseHomeMembers(targetHomeId);
            if (forForm) setFormMembers(members);
            else setHomeMembers(members);
        } catch (loadError: unknown) {
            if (forForm) setFormError(getErrorMessage(loadError));
            else setDialogError(getErrorMessage(loadError));
        } finally {
            if (forForm) setFormLoadingMembers(false);
            else setLoadingMembers(false);
        }
    }

    function openCreateForm() {
        if (!home || !canCreate) return;
        setEditingGroup(null);
        setFormName("");
        setFormMemberIds([]);
        setFormMembers([]);
        setFormError("");
        setDraftExpenses([]);
        setFormOpen(true);
        void loadMembers(home.id, true);
    }

    function openEditForm(group: ExpenseSubgroup) {
        if (!canCreate || !group.canEdit) return;
        setEditingGroup(group);
        setFormName(group.name);
        setFormMemberIds([...(group.memberIds ?? [])]);
        setFormMembers([]);
        setFormError("");
        setDraftExpenses([]);
        setFormOpen(true);
        void loadMembers(group.homeId, true);
    }

    async function submitGroup(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!home || !canCreate || !formName.trim() || formMemberIds.length === 0) {
            setFormError(
                !formName.trim()
                    ? "Informe o nome do subgrupo."
                    : "Selecione pelo menos um morador ativo."
            );
            return;
        }
        setSaving(true);
        setFormError("");
        try {
            const input = { homeId: home.id, name: formName.trim(), memberIds: formMemberIds };
            const saved = editingGroup
                ? await updateExpenseSubgroup(editingGroup.id, input)
                : await createExpenseSubgroup(input);
            const failedDrafts: SubgroupExpenseDraft[] = [];
            for (const draft of draftExpenses) {
                try {
                    await createExpense({
                        ...draft,
                        homeId: saved.homeId,
                        subgroupId: saved.id,
                        scope: "HOME",
                    });
                } catch {
                    failedDrafts.push(draft);
                }
            }
            const { allGroups } = await refreshData();
            setSelectedGroupId(allGroups.find((group) => group.id === saved.id)?.id ?? saved.id);
            if (failedDrafts.length > 0) {
                setDraftExpenses(failedDrafts);
                setEditingGroup(saved);
                setFormName(saved.name);
                setFormMemberIds([...(saved.memberIds ?? [])]);
                setFormError("O subgrupo foi salvo, mas algumas despesas não foram criadas. Revise e tente novamente.");
            } else {
                setFormOpen(false);
                setDraftExpenses([]);
                setNotice(editingGroup ? "Subgrupo atualizado com sucesso." : "Subgrupo criado com sucesso.");
            }
        } catch (saveError: unknown) {
            setFormError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function addMember(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!currentGroup || !canManageCurrent || !memberToAdd || saving) return;
        if (currentGroup.memberIds?.includes(memberToAdd)) {
            setDialogError("Esse morador já participa do subgrupo.");
            return;
        }
        setSaving(true);
        setDialogError("");
        try {
            await updateExpenseSubgroup(currentGroup.id, {
                homeId: currentGroup.homeId,
                name: currentGroup.name,
                memberIds: [...(currentGroup.memberIds ?? []), memberToAdd],
            });
            await refreshData();
            setMemberPickerOpen(false);
            setMemberToAdd("");
            setNotice("Membro adicionado ao subgrupo.");
        } catch (saveError: unknown) {
            setDialogError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function removeMember() {
        if (dialog?.type !== "member-remove" || !currentGroup || !canManageCurrent || saving) return;
        const removeId = dialog.member.id;
        const memberIds = currentGroup.memberIds ?? [];
        if (memberIds.length <= 1) {
            setDialogError("O subgrupo precisa ter pelo menos um membro.");
            return;
        }
        setSaving(true);
        setDialogError("");
        try {
            await updateExpenseSubgroup(currentGroup.id, {
                homeId: currentGroup.homeId,
                name: currentGroup.name,
                memberIds: memberIds.filter((id) => id !== removeId),
            });
            await refreshData();
            setDialog(null);
            setNotice("Membro removido do subgrupo.");
            returnFocusRef.current?.focus();
        } catch (saveError: unknown) {
            setDialogError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function removeGroup() {
        if (dialog?.type !== "subgroup-delete" || !currentGroup || !canManageCurrent || saving) return;
        setSaving(true);
        setDialogError("");
        try {
            await deleteExpenseSubgroup(currentGroup.id);
            const { allGroups } = await refreshData();
            setSelectedGroupId(allGroups.find((group) => group.homeId === homeId)?.id ?? "");
            setDialog(null);
            setNotice("Subgrupo removido com sucesso.");
        } catch (saveError: unknown) {
            setDialogError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    function openMemberDialog(member: ExpenseHomeMember) {
        returnFocusRef.current = document.activeElement as HTMLElement | null;
        setDialogError("");
        setDialog({ type: "member-remove", member });
    }

    function selectHome(nextHomeId: string) {
        setHomeId(nextHomeId);
        const nextGroup = groups.find((group) => group.homeId === nextHomeId);
        setSelectedGroupId(nextGroup?.id ?? "");
        setNotice("");
        setError("");
    }

    return (
        <div className="min-h-screen bg-[#f8f4fa] text-[#29252d] md:flex">
            <AppSidebar activeSection="subgroups" residenceName={home?.name} noResidence={!loading && homes.length === 0} />
            <div className="min-w-0 flex-1">
                <AppPageHeader
                    greetingName={greetingName}
                    residenceName={home?.name ?? (loading ? undefined : "Nenhuma casa ativa")}
                    residencePending={loading && !home}
                />
                <main className="mx-auto max-w-[1500px] p-5 md:p-[30px]">
                    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">Subgrupos</h1>
                            <p className="mt-1 text-sm text-[#625c66]">
                                Gerencie os grupos de despesas compartilhadas da casa.
                            </p>
                        </div>
                        {homes.length > 1 && (
                            <label className="grid gap-1 text-xs font-medium text-[#625c66]">
                                Residência
                                <SystemSelect
                                    aria-label="Trocar residência"
                                    value={homeId}
                                    onChange={(event) => selectHome(event.target.value)}
                                    className="h-10 min-w-48 rounded-lg border border-[#d8d0dc] bg-white px-3 text-sm text-[#29252d]"
                                >
                                    {homes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                                </SystemSelect>
                            </label>
                        )}
                    </div>

                    {notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}
                    {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

                    {loading ? <LoadingPlaceholder label="Carregando subgrupos…" /> : homes.length === 0 ? (
                        <section className="rounded-2xl border border-[#e1dbe5] bg-white p-8 text-center">
                            <House className="mx-auto mb-3 text-[#4e812f]" size={28} aria-hidden="true" />
                            <h2 className="font-semibold">Associe-se a uma residência para acessar os subgrupos</h2>
                        </section>
                    ) : (
                        <>
                            <section aria-label="Resumo dos subgrupos" className="mb-4 grid gap-3 sm:grid-cols-3">
                                <MetricCard icon={<House size={22} />} label="Total de subgrupos" value={visibleGroups.length} />
                                <MetricCard icon={<ReceiptText size={22} />} label="Despesas vinculadas" value={linkedExpenseCount} />
                                <MetricCard icon={<UsersRound size={22} />} label="Membros participantes" value={participantCount} />
                            </section>

                            <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                                <section className="min-h-[440px] rounded-2xl border border-[#e1dbe5] bg-white p-3.5 shadow-sm sm:p-4">
                                    <header className="mb-4 flex items-center justify-between gap-3">
                                        <h2 className="text-lg font-bold">Subgrupos da casa</h2>
                                        {canCreate && <button type="button" onClick={openCreateForm} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#397d16] px-3 text-sm font-semibold text-white transition hover:bg-[#2f6812] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e812f]"><Plus size={16} />Criar subgrupo</button>}
                                    </header>
                                    {visibleGroups.length === 0 ? (
                                        <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-[#ded7e1] px-5 text-center text-sm text-[#716b74]">Nenhum subgrupo cadastrado nesta residência.</div>
                                    ) : (
                                        <ul className="grid gap-2">
                                            {visibleGroups.map((group) => {
                                                const metrics = groupMetrics.get(group.id) ?? { count: 0, total: 0 };
                                                const selected = group.id === currentGroup?.id;
                                                return <li key={group.id}><button type="button" aria-current={selected ? "true" : undefined} onClick={() => setSelectedGroupId(group.id)} className={`flex min-h-[72px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e812f] ${selected ? "border-[#4e812f] bg-[#edf6e8]" : "border-[#e4dee7] bg-white hover:bg-[#faf8fb]"}`}>
                                                    <span className="min-w-0"><span className="block truncate font-semibold">{group.name}</span><span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#625c66]"><span>{group.memberIds?.length ?? group.members.length} {group.memberIds?.length === 1 ? "membro" : "membros"}</span><span aria-hidden="true">•</span><span>{metrics.count} {metrics.count === 1 ? "despesa" : "despesas"}</span></span></span>
                                                    <span className="flex shrink-0 items-center gap-2 font-semibold">{formatCurrency(metrics.total)}<ChevronRight size={18} className="text-[#716b74]" aria-hidden="true" /></span>
                                                </button></li>;
                                            })}
                                        </ul>
                                    )}
                                </section>

                                <section aria-label="Detalhes do subgrupo" className="min-h-[440px] rounded-2xl border border-[#e1dbe5] bg-white p-4 shadow-sm sm:p-5">
                                    {!currentGroup ? <div className="grid min-h-72 place-items-center text-center text-sm text-[#716b74]">Selecione um subgrupo para ver os detalhes.</div> : <>
                                        <header className="mb-4 flex items-center justify-between gap-3 border-b border-[#eee9f0] pb-3">
                                            <div className="min-w-0"><h2 className="truncate text-xl font-bold">{currentGroup.name}</h2>{homes.length > 1 && <p className="mt-0.5 text-xs text-[#716b74]">{currentGroup.homeName}</p>}</div>
                                            {canManageCurrent && <div className="flex gap-2"><button type="button" aria-label={`Editar ${currentGroup.name}`} onClick={() => openEditForm(currentGroup)} className="grid size-10 place-items-center rounded-xl border border-[#d8d0dc] text-[#514c56] hover:bg-[#f5f2f6] focus-visible:outline-2 focus-visible:outline-[#4e812f]"><Pencil size={17} /></button><button type="button" aria-label={`Excluir ${currentGroup.name}`} onClick={() => { setDialogError(""); setDialog({ type: "subgroup-delete" }); }} className="grid size-10 place-items-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500"><Trash2 size={17} /></button></div>}
                                        </header>
                                        <div className="grid gap-4">
                                            <div><h3 className="mb-1 text-sm font-semibold">Nome do subgrupo</h3><p className="rounded-lg border border-[#ded7e1] bg-[#fcfbfd] px-3 py-2 text-sm">{currentGroup.name}</p></div>
                                            {currentGroup.description && <div><h3 className="mb-1 text-sm font-semibold">Descrição</h3><p className="rounded-lg border border-[#ded7e1] bg-[#fcfbfd] px-3 py-2 text-sm">{currentGroup.description}</p></div>}

                                            <section>
                                                <header className="mb-2 flex items-center justify-between gap-2"><h3 className="font-bold">Membros ({currentGroup.memberDetails?.length ?? currentGroup.members.length})</h3>{canManageCurrent && <button type="button" onClick={() => { setDialogError(""); setMemberToAdd(""); setMemberPickerOpen(true); void loadMembers(currentGroup.homeId); }} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#4e812f] px-3 text-sm font-medium text-[#397d16] hover:bg-[#f2f8ef] focus-visible:outline-2 focus-visible:outline-[#4e812f]"><Plus size={16} />Adicionar membro</button>}</header>
                                                <ul className="divide-y divide-[#eee9f0] rounded-xl border border-[#e4dee7]">
                                                    {(currentGroup.memberDetails ?? (currentGroup.members ?? []).map((name, index) => ({ id: currentGroup.memberIds?.[index] ?? `${currentGroup.id}-${index}`, name }))).map((member) => <li key={member.id} className="flex min-h-10 items-center gap-2 px-3"><span className="grid size-8 place-items-center rounded-full bg-[#e7f0fb] text-xs font-semibold text-[#2163a4]">{initials(member.name)}</span><span className="min-w-0 flex-1 truncate text-sm font-medium">{member.name}</span>{canManageCurrent && <button type="button" aria-label={`Remover ${member.name}`} disabled={(currentGroup.memberIds?.length ?? 0) <= 1} onClick={(event) => { openMemberDialog({ id: member.id, name: member.name }); returnFocusRef.current = event.currentTarget; }} className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-40"><Trash2 size={16} /></button>}</li>)}
                                                </ul>
                                            </section>

                                            <section><h3 className="mb-2 font-bold">Despesas vinculadas ({linkedExpenses.length})</h3><div className="overflow-hidden rounded-xl border border-[#e4dee7]"><table className="w-full text-left text-sm"><thead className="bg-[#f7f4f8] text-xs"><tr><th className="px-3 py-2 font-semibold">Descrição</th><th className="px-3 py-2 text-right font-semibold">Valor</th></tr></thead><tbody className="divide-y divide-[#eee9f0]">{linkedExpenses.map((expense) => <tr key={expense.id}><td className="px-3 py-2">{expense.description}</td><td className="whitespace-nowrap px-3 py-2 text-right font-medium">{formatCurrency(expense.totalAmount ?? expense.amount)}</td></tr>)}</tbody></table>{linkedExpenses.length === 0 && <p className="px-3 py-4 text-sm text-[#716b74]">Nenhuma despesa vinculada.</p>}</div></section>
                                        </div>
                                    </>}
                                </section>
                            </div>
                        </>
                    )}
                </main>
            </div>

            {formOpen && <SubgroupModal
                editing={Boolean(editingGroup)}
                expenses={[]}
                draftExpenses={draftExpenses}
                proofUploadingIds={[]}
                homes={home ? [home] : []}
                homeId={home?.id ?? ""}
                name={formName}
                members={formMembers}
                selectedMemberIds={formMemberIds}
                loadingMembers={formLoadingMembers}
                saving={saving}
                error={formError}
                onHomeChange={() => undefined}
                onNameChange={setFormName}
                onDraftExpensesChange={setDraftExpenses}
                onEditExpense={() => undefined}
                onProofUpload={() => undefined}
                onToggleMember={(memberId) => setFormMemberIds((ids) => ids.includes(memberId) ? ids.filter((id) => id !== memberId) : [...ids, memberId])}
                onClose={() => setFormOpen(false)}
                onSubmit={(event) => void submitGroup(event)}
            />}

            {memberPickerOpen && currentGroup && <div className="fixed inset-0 z-50 grid place-items-center bg-[#17131a]/50 p-4" onMouseDown={(event) => event.target === event.currentTarget && !saving && setMemberPickerOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="add-member-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"><header className="mb-4 flex items-center justify-between"><h2 id="add-member-title" className="text-lg font-bold">Adicionar membro</h2><button type="button" aria-label="Fechar" disabled={saving} onClick={() => setMemberPickerOpen(false)}><X size={20} /></button></header><form onSubmit={(event) => void addMember(event)} className="grid gap-4">{dialogError && <p role="alert" className="text-sm text-red-700">{dialogError}</p>}{loadingMembers ? <LoadingPlaceholder label="Carregando moradores…" /> : availableMembers.length ? <SystemSelect aria-label="Morador" value={memberToAdd} onChange={(event) => setMemberToAdd(event.target.value)} className="h-10 rounded-lg border border-[#d8d0dc] bg-white px-3"><option value="">Selecione um morador</option>{availableMembers.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</SystemSelect> : <p className="text-sm text-[#716b74]">Todos os moradores ativos já participam deste subgrupo.</p>}<footer className="flex justify-end gap-2"><button type="button" disabled={saving} onClick={() => setMemberPickerOpen(false)} className="rounded-lg border border-[#d8d0dc] px-4 py-2 text-sm">Cancelar</button><button type="submit" disabled={saving || loadingMembers || !memberToAdd || !availableMembers.length} className="rounded-lg bg-[#397d16] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Adicionando…" : "Adicionar membro"}</button></footer></form></section></div>}

            {dialog && currentGroup && <ConfirmationDialog
                title={dialog.type === "member-remove" ? "Remover membro" : "Remover subgrupo"}
                busy={saving}
                onClose={() => { setDialog(null); setDialogError(""); returnFocusRef.current?.focus(); }}
                onConfirm={() => void (dialog.type === "member-remove" ? removeMember() : removeGroup())}
            >
                {dialogError && <p role="alert" className="mb-2 text-sm text-red-700">{dialogError}</p>}
                {dialog.type === "member-remove"
                    ? `Tem certeza que deseja remover o membro ${dialog.member.name} deste subgrupo?`
                    : `Tem certeza que deseja remover o subgrupo ${currentGroup.name}? As despesas históricas serão preservadas.`}
            </ConfirmationDialog>}
        </div>
    );
}

function MetricCard({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
    return <article className="flex min-h-[84px] items-center gap-3 rounded-2xl border border-[#e1dbe5] bg-white px-3.5 py-3 shadow-sm"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#edf6e8] text-[#397d16]">{icon}</span><span><span className="block text-xs font-medium text-[#514c56]">{label}</span><strong className="mt-0.5 block text-2xl leading-none">{value}</strong></span></article>;
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Download, House, Plus, Search, Tags, Trash2, X } from "lucide-react";
import { getPetResidences } from "@/features/pets/api/pets.api";
import type { PetResidence } from "@/features/pets/api/pets.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
    createPantryCategory,
    createPantryItem,
    deletePantryCategory,
    deletePantryItem,
    getPantryCategories,
    getPantryItems,
    getPantryMembers,
    registerPantryMovement,
    updatePantryCategory,
    updatePantryItem,
} from "@/features/pantry/api/pantry.api";
import type {
    PantryCategory,
    PantryItem,
    PantryItemInput,
    PantryMember,
    PantryMovementType,
} from "@/features/pantry/api/pantry.api";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppPageHeader } from "@/components/layout/AppPageHeader";
import { ResidenceScopeControl } from "@/components/layout/ResidenceScopeControl";
import { getResidencePreferences } from "@/features/settings/api/settings.api";
import { canCreateOrEditResidenceContent } from "@/features/residences/permissions";
import { PantryItemsTable } from "@/features/pantry/components/PantryItemsTable";
import { SelectFilter, TabButton } from "@/features/pantry/components/PantryControls";
import { PantryCategoryModal } from "@/features/pantry/components/PantryCategoryModal";
import { PantryItemModal } from "@/features/pantry/components/PantryItemModal";
import { PantryMovementModal } from "@/features/pantry/components/PantryMovementModal";
import {
    formatQuantity,
    getErrorMessage,
    initialForm,
    isExpiringSoon,
    localDateString,
    pantryUnitRequiresInteger,
    type ItemFormState,
    type ItemModalState,
    type MovementModalState,
    type TabKey,
} from "@/features/pantry/lib/pantry.utils";
import { createPantryPdf, type PantryReportType } from "@/features/pantry/lib/pantry-export";

export default function PantryPage() {
    const { user } = useAuth();
    const [residences, setResidences] = useState<PetResidence[]>([]);
    const [residenceId, setResidenceId] = useState("");
    const [members, setMembers] = useState<PantryMember[]>([]);
    const [categories, setCategories] = useState<PantryCategory[]>([]);
    const [items, setItems] = useState<PantryItem[]>([]);
    const [showExpired, setShowExpired] = useState(true);
    const [personalMode, setPersonalMode] = useState(false);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [activeTab, setActiveTab] = useState<TabKey>("all");
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [expirationFilter, setExpirationFilter] = useState("all");
    const [responsibleFilter, setResponsibleFilter] = useState("");
    const [itemModal, setItemModal] = useState<ItemModalState>(null);
    const [movementModal, setMovementModal] = useState<MovementModalState>(null);
    const [itemToDelete, setItemToDelete] = useState<PantryItem | null>(null);
    const [movementQuantity, setMovementQuantity] = useState("1");
    const [movementError, setMovementError] = useState("");
    const [form, setForm] = useState<ItemFormState>(initialForm);
    const [formError, setFormError] = useState("");
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [categoryDraft, setCategoryDraft] = useState("");
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [categoryError, setCategoryError] = useState("");
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [exportBusy, setExportBusy] = useState(false);
    const [exportError, setExportError] = useState("");

    const residence = useMemo(
        () => residences.find((item) => item.id === residenceId) ?? null,
        [residences, residenceId]
    );
    const currentMemberId = residence?.membership?.id ?? "";
    const canManageHouse =
        residence?.membership?.role === "LIDER" || residence?.membership?.role === "ADMINISTRADOR";
    const canEditResidenceContent = canCreateOrEditResidenceContent(
        residence?.membership?.role,
        residence?.creationEditPolicy,
        residence?.membership?.canEditContent
    );
    const canManageCategories = canEditResidenceContent;

    const loadResidenceData = useCallback(async (id: string) => {
        const [nextMembers, nextItems, nextCategories, preferences] = await Promise.all([
            getPantryMembers(id),
            getPantryItems(id),
            getPantryCategories(id),
            getResidencePreferences(id),
        ]);
        setMembers(nextMembers);
        setItems(nextItems);
        setCategories(nextCategories);
        setShowExpired(preferences.pantry.showExpired);
    }, []);

    useEffect(() => {
        let active = true;
        getPetResidences()
            .then(async (available) => {
                if (!active) return;
                setResidences(available);
                if (available.length > 0) {
                    setResidenceId(available[0].id);
                    await loadResidenceData(available[0].id);
                }
            })
            .catch((loadError: unknown) => {
                if (active) setError(getErrorMessage(loadError));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [loadResidenceData]);

    useEffect(() => {
        if (!itemModal && !movementModal && !categoryModalOpen) return;
        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setItemModal(null);
                setMovementModal(null);
                setCategoryModalOpen(false);
            }
        }
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [categoryModalOpen, itemModal, movementModal]);

    const filteredItems = useMemo(() => {
        const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
        return items.filter((item) => {
            if (!showExpired && item.expirationDate && item.expirationDate < localDateString())
                return false;
            if (activeTab === "communal" && item.property !== "COMUNITARIO") return false;
            if (activeTab === "private" && item.property === "COMUNITARIO") return false;
            if ((personalMode || activeTab === "mine") && !item.isMine) return false;
            if (categoryFilter && item.categoryId !== categoryFilter) return false;
            if (responsibleFilter === "__house__" && item.property !== "COMUNITARIO") return false;
            if (
                responsibleFilter &&
                responsibleFilter !== "__house__" &&
                item.ownerMemberId !== responsibleFilter
            )
                return false;
            if (
                normalizedSearch &&
                !`${item.name} ${item.category} ${item.ownerName}`
                    .toLocaleLowerCase("pt-BR")
                    .includes(normalizedSearch)
            )
                return false;
            if (
                expirationFilter === "expired" &&
                (!item.expirationDate || item.expirationDate >= localDateString())
            )
                return false;
            if (expirationFilter === "soon" && !isExpiringSoon(item.expirationDate)) return false;
            if (
                expirationFilter === "valid" &&
                (!item.expirationDate || item.expirationDate < localDateString())
            )
                return false;
            return true;
        });
    }, [
        activeTab,
        categoryFilter,
        expirationFilter,
        items,
        personalMode,
        responsibleFilter,
        search,
        showExpired,
    ]);

    const tabCounts = useMemo(
        () => ({
            all: items.length,
            communal: items.filter((item) => item.property === "COMUNITARIO").length,
            private: items.filter((item) => item.property !== "COMUNITARIO").length,
            mine: items.filter((item) => item.isMine).length,
        }),
        [items]
    );

    async function exportPantry(reportType: PantryReportType) {
        if (exportBusy) return;
        setExportBusy(true);
        setExportError("");
        setExportMenuOpen(false);
        try {
            await new Promise((resolve) => window.setTimeout(resolve, 100));
            createPantryPdf(filteredItems, reportType, personalMode ? undefined : residence?.name);
        } catch {
            setExportError("Não foi possível gerar o PDF. Tente novamente.");
        } finally {
            setExportBusy(false);
        }
    }

    async function changeResidence(id: string) {
        setPersonalMode(false);
        setResidenceId(id);
        setMembers([]);
        setCategories([]);
        setItems([]);
        setLoading(true);
        setError("");
        setNotice("");
        try {
            await loadResidenceData(id);
        } catch (loadError: unknown) {
            setError(getErrorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }

    function openCreateModal() {
        setForm({
            ...initialForm,
            categoryId: categories[0]?.id ?? "",
            ownerMemberId: currentMemberId,
        });
        setFormError("");
        setItemModal({ mode: "create" });
    }

    function openEditModal(item: PantryItem) {
        setForm({
            name: item.name,
            categoryId: item.categoryId ?? "",
            property: item.property,
            ownerMemberId: item.ownerMemberId ?? currentMemberId,
            unit: item.unit,
            quantity: String(item.quantity),
            minimumQuantity: item.minimumQuantity === null ? "" : String(item.minimumQuantity),
            expirationDate: item.expirationDate ?? "",
        });
        setFormError("");
        setItemModal({ mode: "edit", item });
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError("");
        if (!residenceId) {
            setFormError("Selecione uma residência ativa para usar a despensa.");
            return;
        }
        const quantity = Number(form.quantity.replace(",", "."));
        const minimumQuantity = form.minimumQuantity.trim()
            ? Number(form.minimumQuantity.replace(",", "."))
            : null;
        if (!form.name.trim() || !form.categoryId) {
            setFormError("Informe o nome e a categoria do item.");
            return;
        }
        if (itemModal?.mode === "create" && (!Number.isFinite(quantity) || quantity < 0)) {
            setFormError("Informe uma quantidade inicial válida.");
            return;
        }
        if (
            itemModal?.mode === "create" &&
            pantryUnitRequiresInteger(form.unit) &&
            !Number.isInteger(quantity)
        ) {
            setFormError("Para un, pacote, g ou ml, informe uma quantidade inteira.");
            return;
        }
        if (
            itemModal?.mode === "create" &&
            !pantryUnitRequiresInteger(form.unit) &&
            Math.round(quantity * 10) !== quantity * 10
        ) {
            setFormError("Para kg ou L, use frações em passos de 0,1.");
            return;
        }
        if (
            minimumQuantity !== null &&
            (!Number.isFinite(minimumQuantity) || minimumQuantity < 0)
        ) {
            setFormError("Informe uma quantidade mínima válida.");
            return;
        }
        if (
            minimumQuantity !== null &&
            pantryUnitRequiresInteger(form.unit) &&
            !Number.isInteger(minimumQuantity)
        ) {
            setFormError("Para un, pacote, g ou ml, a quantidade mínima deve ser inteira.");
            return;
        }
        if (
            minimumQuantity !== null &&
            !pantryUnitRequiresInteger(form.unit) &&
            Math.round(minimumQuantity * 10) !== minimumQuantity * 10
        ) {
            setFormError("Para kg ou L, a quantidade mínima deve usar passos de 0,1.");
            return;
        }
        setBusy(true);
        try {
            if (itemModal?.mode === "edit") {
                await updatePantryItem(residenceId, itemModal.item.id, {
                    name: form.name.trim(),
                    categoryId: form.categoryId,
                    property: form.property,
                    ownerMemberId: form.property === "DONO_ESPECIFICO" ? form.ownerMemberId : null,
                    unit: form.unit,
                    minimumQuantity,
                    expirationDate: form.expirationDate || null,
                });
                setNotice("Item atualizado.");
            } else {
                const payload: PantryItemInput = {
                    name: form.name.trim(),
                    categoryId: form.categoryId,
                    property: form.property,
                    ownerMemberId: form.property === "DONO_ESPECIFICO" ? form.ownerMemberId : null,
                    unit: form.unit,
                    initialQuantity: quantity,
                    minimumQuantity,
                    expirationDate: form.expirationDate || null,
                };
                await createPantryItem(residenceId, payload);
                setNotice("Item adicionado à despensa.");
            }
            await loadResidenceData(residenceId);
            setItemModal(null);
        } catch (saveError: unknown) {
            setFormError(getErrorMessage(saveError));
        } finally {
            setBusy(false);
        }
    }

    function openMovementModal(item: PantryItem, type: PantryMovementType) {
        setMovementQuantity("1");
        setMovementError("");
        setMovementModal({ item, type });
    }

    async function adjustQuantity(item: PantryItem, type: PantryMovementType, quantity: number) {
        if (!residenceId) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await registerPantryMovement(residenceId, item.id, type, quantity);
            setMovementModal(null);
            setNotice(
                type === "ENTRADA"
                    ? `Entrada de ${formatQuantity(quantity, item.unit)} registrada para ${item.name}.`
                    : `${type === "DESCARTE" ? "Descarte" : "Consumo"} de ${formatQuantity(quantity, item.unit)} registrado para ${item.name}.`
            );
            try {
                await loadResidenceData(residenceId);
            } catch (refreshError: unknown) {
                setError(getErrorMessage(refreshError));
            }
        } catch (movementError: unknown) {
            setMovementError(getErrorMessage(movementError));
        } finally {
            setBusy(false);
        }
    }

    async function handleMovementSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!movementModal) return;
        const normalizedQuantity = movementQuantity.trim().replace(",", ".");
        const quantity = Number(normalizedQuantity);
        if (
            !normalizedQuantity ||
            !Number.isFinite(quantity) ||
            quantity < 0.01 ||
            quantity > 99999999 ||
            (pantryUnitRequiresInteger(movementModal.item.unit)
                ? !/^\d+$/.test(normalizedQuantity)
                : !/^\d+(\.\d)?$/.test(normalizedQuantity))
        ) {
            setMovementError(
                pantryUnitRequiresInteger(movementModal.item.unit)
                    ? "Informe uma quantidade inteira para esta unidade."
                    : "Informe uma quantidade positiva em passos de 0,1."
            );
            return;
        }
        await adjustQuantity(movementModal.item, movementModal.type, quantity);
    }

    async function removeItem(item: PantryItem) {
        setError("");
        setItemToDelete(item);
    }

    async function confirmRemoveItem() {
        if (!residenceId || !itemToDelete || busy) return;
        setBusy(true);
        setError("");
        try {
            await deletePantryItem(residenceId, itemToDelete.id);
            setItems((current) => current.filter((candidate) => candidate.id !== itemToDelete.id));
            setNotice("Item removido da despensa.");
            setItemToDelete(null);
        } catch (deleteError: unknown) {
            setError(getErrorMessage(deleteError));
        } finally {
            setBusy(false);
        }
    }

    function openCategoryModal() {
        setCategoryDraft("");
        setEditingCategoryId(null);
        setCategoryError("");
        setCategoryModalOpen(true);
    }

    function editCategory(category: PantryCategory) {
        setEditingCategoryId(category.id);
        setCategoryDraft(category.name);
        setCategoryError("");
    }

    async function saveCategory(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!residenceId || !categoryDraft.trim()) return;
        setBusy(true);
        setCategoryError("");
        try {
            if (editingCategoryId) {
                await updatePantryCategory(residenceId, editingCategoryId, categoryDraft.trim());
                setNotice("Categoria atualizada.");
            } else {
                await createPantryCategory(residenceId, categoryDraft.trim());
                setNotice("Categoria criada.");
            }
            setCategoryDraft("");
            setEditingCategoryId(null);
            await loadResidenceData(residenceId);
        } catch (saveError: unknown) {
            setCategoryError(getErrorMessage(saveError));
        } finally {
            setBusy(false);
        }
    }

    async function removeCategory(category: PantryCategory) {
        if (!residenceId || !window.confirm(`Excluir a categoria “${category.name}”?`)) return;
        setBusy(true);
        setCategoryError("");
        try {
            await deletePantryCategory(residenceId, category.id);
            if (categoryFilter === category.id) setCategoryFilter("");
            setNotice("Categoria removida.");
            await loadResidenceData(residenceId);
        } catch (removeError: unknown) {
            setCategoryError(getErrorMessage(removeError));
        } finally {
            setBusy(false);
        }
    }

    const memberName =
        user?.name?.trim() ||
        members.find((member) => member.id === currentMemberId)?.name ||
        user?.email?.split("@")[0] ||
        "Morador";

    return (
        <div className="min-h-screen bg-[#f8f4fa] text-[#29252d] md:flex">
            <AppSidebar activeSection="pantry" residenceName={residence?.name} />
            <div className="min-w-0 flex-1">
                <AppPageHeader
                    greetingName={memberName}
                    residenceName={
                        personalMode
                            ? undefined
                            : (residence?.name ?? (loading ? undefined : "Nenhuma casa ativa"))
                    }
                    residencePending={loading && !personalMode && !residenceId}
                    subtitle={personalMode ? "Itens pessoais da despensa" : undefined}
                    residenceControl={
                        residences.length > 0 ? (
                            <ResidenceScopeControl
                                label="Contexto da despensa"
                                personal={personalMode}
                                residences={residences}
                                residenceId={residenceId}
                                residenceLabel="Trocar residência"
                                disabled={loading}
                                onPersonal={() => {
                                    setPersonalMode(true);
                                    setActiveTab("all");
                                }}
                                onHouse={() => setPersonalMode(false)}
                                onResidenceChange={(id) => void changeResidence(id)}
                            />
                        ) : null
                    }
                />

                <main className="mx-auto max-w-[1500px] p-4 md:p-6">
                    {error && (
                        <div
                            role="alert"
                            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                        >
                            {error}
                        </div>
                    )}
                    {notice && (
                        <div
                            role="status"
                            className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
                        >
                            {notice}
                        </div>
                    )}
                    {exportError && (
                        <div
                            role="alert"
                            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                        >
                            {exportError}
                        </div>
                    )}

                    {!loading && residences.length === 0 ? (
                        <section className="rounded-xl border border-[#d6cdd9] bg-[#fffaff] p-8 text-center">
                            <House className="mx-auto mb-3 text-[#4e812f]" size={32} />
                            <h2 className="font-semibold">Nenhuma casa ativa</h2>
                            <p className="mt-2 text-sm text-[#77717c]">
                                Entre ou crie uma residência para acessar a despensa.
                            </p>
                        </section>
                    ) : (
                        <>
                            <div className="mb-5">
                                <h1 className="text-xl font-bold tracking-tight">Despensa</h1>
                                <p className="mt-1 text-sm text-[#77717c]">
                                    Organize os itens, categorias e validades da casa.
                                </p>
                            </div>
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                                <div
                                    className="flex flex-wrap gap-1 rounded-xl bg-[#f1edf3] p-1"
                                    role="tablist"
                                    aria-label="Tipo de item"
                                >
                                    <TabButton
                                        label="Todos"
                                        count={tabCounts.all}
                                        active={activeTab === "all"}
                                        onClick={() => setActiveTab("all")}
                                    />
                                    <TabButton
                                        label="Comunitários"
                                        count={tabCounts.communal}
                                        active={activeTab === "communal"}
                                        onClick={() => setActiveTab("communal")}
                                    />
                                    <TabButton
                                        label="Privados"
                                        count={tabCounts.private}
                                        active={activeTab === "private"}
                                        onClick={() => setActiveTab("private")}
                                    />
                                    <TabButton
                                        label="Meus itens"
                                        count={tabCounts.mine}
                                        active={activeTab === "mine"}
                                        onClick={() => setActiveTab("mine")}
                                    />
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <div className="relative">
                                        <button
                                            type="button"
                                            aria-haspopup="menu"
                                            aria-expanded={exportMenuOpen}
                                            disabled={!residenceId || loading || exportBusy}
                                            onClick={() => setExportMenuOpen((open) => !open)}
                                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#d9d1de] bg-white px-4 text-sm font-medium text-[#514c56] hover:bg-[#f6f2f7] disabled:opacity-50"
                                        >
                                            <Download size={16} />
                                            {exportBusy ? "Gerando PDF…" : "Exportar PDF"}
                                        </button>
                                        {exportMenuOpen && (
                                            <div
                                                role="menu"
                                                aria-label="Tipo de relatório PDF"
                                                className="absolute right-0 z-20 mt-2 grid min-w-56 gap-1 rounded-lg border border-[#d9d1de] bg-white p-2 shadow-lg"
                                            >
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    disabled={exportBusy}
                                                    onClick={() => void exportPantry("complete")}
                                                    className="rounded-md px-3 py-2 text-left text-sm hover:bg-[#f6f2f7] disabled:opacity-50"
                                                >
                                                    Relatório completo da despensa
                                                </button>
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    disabled={exportBusy}
                                                    onClick={() =>
                                                        void exportPantry("replenishment")
                                                    }
                                                    className="rounded-md px-3 py-2 text-left text-sm hover:bg-[#f6f2f7] disabled:opacity-50"
                                                >
                                                    Relatório de itens para reposição
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={openCategoryModal}
                                        disabled={!residenceId || busy || !canEditResidenceContent}
                                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#d9d1de] bg-white px-4 text-sm font-medium text-[#514c56] hover:bg-[#f6f2f7] disabled:opacity-50"
                                    >
                                        <Tags size={16} />
                                        Gerenciar categorias
                                    </button>
                                    <button
                                        type="button"
                                        onClick={openCreateModal}
                                        disabled={
                                            !residenceId ||
                                            busy ||
                                            !canEditResidenceContent ||
                                            categories.length === 0
                                        }
                                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#4e812f] px-5 text-sm font-medium text-white hover:bg-[#3f6c26] disabled:opacity-50"
                                    >
                                        <Plus size={17} /> Adicionar item
                                    </button>
                                </div>
                            </div>

                            <section className="overflow-hidden rounded-xl border border-[#d6cdd9] bg-[#fffaff]">
                                <div className="grid gap-2 border-b border-[#e2dbe5] p-3 md:grid-cols-[minmax(200px,1fr)_150px_150px_175px]">
                                    <label className="relative">
                                        <Search
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#89828d]"
                                            size={16}
                                        />
                                        <input
                                            value={search}
                                            onChange={(event) => setSearch(event.target.value)}
                                            placeholder="Buscar item..."
                                            className="h-10 w-full rounded-lg border border-[#d9d1de] bg-[#fffaff] pl-9 pr-3 text-sm outline-none focus:border-[#4e812f]"
                                        />
                                    </label>
                                    <SelectFilter
                                        label="Categoria"
                                        value={categoryFilter}
                                        onChange={setCategoryFilter}
                                    >
                                        <option value="">Todas</option>
                                        {categories.map((category) => (
                                            <option key={category.id} value={category.id}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </SelectFilter>
                                    <SelectFilter
                                        label="Validade"
                                        value={expirationFilter}
                                        onChange={setExpirationFilter}
                                    >
                                        <option value="all">Todas</option>
                                        <option value="soon">Vence em 7 dias</option>
                                        <option value="expired">Vencidos</option>
                                        <option value="valid">Dentro da validade</option>
                                    </SelectFilter>
                                    <SelectFilter
                                        label="Responsável"
                                        value={responsibleFilter}
                                        onChange={setResponsibleFilter}
                                    >
                                        <option value="">Todos</option>
                                        <option value="__house__">Casa</option>
                                        {members.map((member) => (
                                            <option key={member.id} value={member.id}>
                                                {member.name}
                                            </option>
                                        ))}
                                    </SelectFilter>
                                </div>

                                <PantryItemsTable
                                    items={filteredItems}
                                    totalItems={items.length}
                                    loading={loading}
                                    busy={busy}
                                    canManageHouse={canManageHouse}
                                    canEditResidenceContent={canEditResidenceContent}
                                    currentMemberId={currentMemberId}
                                    onMovement={openMovementModal}
                                    onEdit={openEditModal}
                                    onRemove={(item) => void removeItem(item)}
                                />
                            </section>
                        </>
                    )}
                </main>
            </div>
            <PantryCategoryModal
                categoryModalOpen={categoryModalOpen}
                categories={categories}
                canManageCategories={canManageCategories}
                busy={busy}
                categoryDraft={categoryDraft}
                setCategoryDraft={setCategoryDraft}
                editingCategoryId={editingCategoryId}
                categoryError={categoryError}
                onClose={() => setCategoryModalOpen(false)}
                onSave={(event) => void saveCategory(event)}
                onEdit={editCategory}
                onRemove={(category) => void removeCategory(category)}
                onCancelEdit={() => {
                    setEditingCategoryId(null);
                    setCategoryDraft("");
                    setCategoryError("");
                }}
            />{" "}
            <PantryItemModal
                itemModal={itemModal}
                form={form}
                setForm={setForm}
                categories={categories}
                members={members}
                busy={busy}
                formError={formError}
                onClose={() => setItemModal(null)}
                onSubmit={(event) => void handleSubmit(event)}
            />{" "}
            <PantryMovementModal
                movementModal={movementModal}
                busy={busy}
                movementQuantity={movementQuantity}
                setMovementQuantity={setMovementQuantity}
                movementError={movementError}
                setMovementError={setMovementError}
                onClose={() => setMovementModal(null)}
                onSubmit={(event) => void handleMovementSubmit(event)}
            />
            {itemToDelete && (
                <div
                    className="fixed inset-0 z-[60] grid place-items-center bg-[#17131a]/50 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !busy) setItemToDelete(null);
                    }}
                >
                    <section
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-pantry-item-title"
                        aria-describedby="delete-pantry-item-description"
                        className="w-full max-w-[400px] rounded-2xl bg-[#fffaff] p-6 shadow-2xl"
                    >
                        <div className="mb-4 flex items-start justify-between">
                            <div className="grid size-10 place-items-center rounded-full bg-red-100 text-red-700">
                                <Trash2 size={19} aria-hidden="true" />
                            </div>
                            <button
                                type="button"
                                aria-label="Fechar confirmação"
                                disabled={busy}
                                onClick={() => setItemToDelete(null)}
                                className="grid size-8 place-items-center rounded text-[#514c56] hover:bg-[#f1edf3] disabled:opacity-50"
                            >
                                <X size={18} aria-hidden="true" />
                            </button>
                        </div>
                        <h2 id="delete-pantry-item-title" className="text-lg font-semibold">
                            Remover item da despensa?
                        </h2>
                        <p
                            id="delete-pantry-item-description"
                            className="mt-2 text-sm text-[#716b74]"
                        >
                            “{itemToDelete.name}” será removido da lista da casa.
                        </p>
                        {error && (
                            <p role="alert" className="mt-3 text-sm text-red-700">
                                {error}
                            </p>
                        )}
                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setItemToDelete(null)}
                                disabled={busy}
                                className="h-9 rounded-md border border-[#cfc6d1] px-4 text-xs font-medium hover:bg-[#f3eff5] disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={() => void confirmRemoveItem()}
                                disabled={busy}
                                className="h-9 rounded-md bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                {busy ? "Removendo…" : "Remover item"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

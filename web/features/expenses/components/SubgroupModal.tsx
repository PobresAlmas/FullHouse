"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { LoadingPlaceholder } from "@/components/ui/loading-placeholder";
import { SystemSelect } from "@/components/ui/system-select";
import type {
    CreateExpenseInput,
    Expense,
    ExpenseHome,
    ExpenseHomeMember,
} from "@/features/expenses/api/expenses.api";
import { ExpenseRecurrenceFields } from "@/features/expenses/components/ExpenseFormModal";
import { SharedExpenseRow } from "@/features/expenses/components/SharedExpenseRow";
import {
    amountToCents,
    equalAllocations,
    formatCurrency,
    isValidDate,
} from "@/features/expenses/lib/finance-format";

type SubgroupExpenseDraft = Pick<
    CreateExpenseInput,
    | "description"
    | "amount"
    | "date"
    | "paymentDate"
    | "paymentStatus"
    | "allocations"
    | "recurrence"
>;

export function SubgroupModal({
    editing,
    expenses,
    draftExpenses,
    proofUploadingIds,
    homes,
    homeId,
    name,
    members,
    selectedMemberIds,
    loadingMembers,
    saving,
    error,
    onHomeChange,
    onNameChange,
    onDraftExpensesChange,
    onEditExpense,
    onProofUpload,
    onToggleMember,
    onClose,
    onSubmit,
}: {
    editing: boolean;
    expenses: Expense[];
    draftExpenses: SubgroupExpenseDraft[];
    proofUploadingIds: string[];
    homes: ExpenseHome[];
    homeId: string;
    name: string;
    members: ExpenseHomeMember[];
    selectedMemberIds: string[];
    loadingMembers: boolean;
    saving: boolean;
    error: string;
    onHomeChange: (homeId: string) => void;
    onNameChange: (name: string) => void;
    onDraftExpensesChange: (drafts: SubgroupExpenseDraft[]) => void;
    onEditExpense: (expense: Expense) => void;
    onProofUpload: (expense: Expense, file: File) => void;
    onToggleMember: (memberId: string) => void;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
    const selectedMembers = members.filter((member) => selectedMemberIds.includes(member.id));
    const [newExpense, setNewExpense] = useState<SubgroupExpenseDraft>({
        description: "",
        amount: "",
        date: "",
        paymentDate: "",
        paymentStatus: "PENDING",
        recurrence: null,
    });
    const [newExpenseError, setNewExpenseError] = useState("");
    const totalCents =
        expenses.reduce(
            (sum, expense) => sum + amountToCents(expense.totalAmount ?? expense.amount),
            0
        ) + draftExpenses.reduce((sum, expense) => sum + amountToCents(expense.amount), 0);
    const memberTotals = selectedMembers.map((member) => {
        const expenseCents = expenses.reduce((sum, expense) => {
            const allocation = expense.allocations?.find(
                (item) => item.participationId === member.id
            );
            if (allocation) return sum + amountToCents(allocation.amount);
            if (expense.allocationStrategy === "PERSONALIZADO") return sum;
            const equalShare = equalAllocations(
                expense.totalAmount ?? expense.amount,
                selectedMembers
            ).find((item) => item.participationId === member.id);
            return sum + amountToCents(equalShare?.amount ?? "0");
        }, 0);
        const draftCents = draftExpenses.reduce((sum, expense) => {
            const allocation = expense.allocations?.find(
                (item) => item.participationId === member.id
            );
            if (allocation) return sum + amountToCents(allocation.amount);
            const equalShare = equalAllocations(expense.amount, selectedMembers).find(
                (item) => item.participationId === member.id
            );
            return sum + amountToCents(equalShare?.amount ?? "0");
        }, 0);
        return { ...member, cents: expenseCents + draftCents };
    });
    const draftAllocationTotal = (newExpense.allocations ?? []).reduce(
        (sum, allocation) => sum + amountToCents(allocation.amount),
        0
    );

    function addDraftExpense() {
        setNewExpenseError("");
        if (selectedMembers.length === 0) {
            setNewExpenseError(
                "Selecione os participantes do subgrupo antes de adicionar despesas."
            );
            return;
        }
        if (!newExpense.description.trim() || !newExpense.amount || !newExpense.date) {
            setNewExpenseError("Preencha descrição, valor e vencimento da despesa.");
            return;
        }
        if (amountToCents(newExpense.amount) <= 0 || !isValidDate(newExpense.date)) {
            setNewExpenseError("Informe um valor maior que zero e uma data de vencimento válida.");
            return;
        }
        if (newExpense.paymentStatus === "PAID" && !newExpense.paymentDate) {
            setNewExpenseError("Informe a data em que esta despesa foi paga.");
            return;
        }
        if (
            newExpense.recurrence?.endDate &&
            (!isValidDate(newExpense.recurrence.endDate) ||
                newExpense.recurrence.endDate < newExpense.date)
        ) {
            setNewExpenseError("A data final deve ser igual ou posterior ao primeiro vencimento.");
            return;
        }
        if (newExpense.allocations && draftAllocationTotal !== amountToCents(newExpense.amount)) {
            setNewExpenseError("A divisão precisa somar exatamente o valor da despesa.");
            return;
        }
        onDraftExpensesChange([
            ...draftExpenses,
            {
                ...newExpense,
                description: newExpense.description.trim(),
                amount: newExpense.amount.replace(",", "."),
                paymentDate: newExpense.paymentStatus === "PAID" ? newExpense.paymentDate : null,
            },
        ]);
        setNewExpense({
            description: "",
            amount: "",
            date: "",
            paymentDate: "",
            paymentStatus: "PENDING",
            recurrence: null,
        });
    }
    return (
        <div
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#17131a]/55 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="subgroup-modal-title"
                className="my-auto w-full max-w-[560px] rounded-2xl bg-[#fffaff] px-6 py-5 shadow-2xl sm:px-8"
            >
                <header className="mb-5 flex items-center justify-between border-b border-[#958e98] pb-2">
                    <h2 id="subgroup-modal-title" className="text-xl font-semibold">
                        {editing ? "Editar subgrupo" : "Criar subgrupo"}
                    </h2>
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={onClose}
                        className="grid size-8 place-items-center rounded text-[#514c56] hover:bg-[#f1edf3]"
                    >
                        <X size={20} />
                    </button>
                </header>
                <form onSubmit={onSubmit} noValidate className="grid gap-4">
                    {error && (
                        <div
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-800"
                        >
                            {error}
                        </div>
                    )}
                    {homes.length > 1 ? (
                        <label className="grid gap-1.5 text-xs font-medium">
                            Residência
                            <SystemSelect
                                aria-label="Residência"
                                value={homeId}
                                onChange={(event) => onHomeChange(event.target.value)}
                                className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal"
                            >
                                {homes.map((home) => (
                                    <option key={home.id} value={home.id}>
                                        {home.name}
                                    </option>
                                ))}
                            </SystemSelect>
                        </label>
                    ) : (
                        <p className="text-sm text-[#625c66]">Residência: {homes[0]?.name}</p>
                    )}
                    <label className="grid gap-1.5 text-xs font-medium">
                        <span>
                            Nome do subgrupo <span className="text-red-600">*</span>
                        </span>
                        <input
                            autoFocus
                            required
                            maxLength={150}
                            value={name}
                            onChange={(event) => onNameChange(event.target.value)}
                            placeholder="Ex.: Grupo do café"
                            aria-invalid={error === "Informe o nome do subgrupo." && !name.trim()}
                            className={`h-10 rounded-md border ${error === "Informe o nome do subgrupo." && !name.trim() ? "border-red-500" : "border-[#cfc6d1]"} bg-white px-3 text-sm font-normal`}
                        />
                    </label>
                    <fieldset className="grid gap-2">
                        <legend className="text-xs font-medium">
                            Integrantes do grupo <span className="text-red-600">*</span>
                        </legend>
                        {loadingMembers ? (
                            <LoadingPlaceholder label="Carregando moradores…" />
                        ) : members.length === 0 ? (
                            <p className="text-sm text-[#716b74]">
                                Nenhum morador ativo disponível.
                            </p>
                        ) : (
                            <div
                                className={`max-h-48 space-y-1 overflow-y-auto rounded-lg border p-2 ${error === "Selecione pelo menos um morador." && selectedMemberIds.length === 0 ? "border-red-500" : "border-[#ddd6df]"}`}
                            >
                                {members.map((member) => (
                                    <label
                                        key={member.id}
                                        className="flex cursor-pointer items-center gap-2 rounded px-2 py-2 text-sm hover:bg-[#f5f2f6]"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedMemberIds.includes(member.id)}
                                            onChange={() => onToggleMember(member.id)}
                                        />
                                        {member.name}
                                    </label>
                                ))}
                            </div>
                        )}
                        {selectedMemberIds.length > 0 && (
                            <div
                                className="flex flex-wrap gap-1.5"
                                aria-label="Integrantes selecionados"
                            >
                                {selectedMemberIds.map((memberId) => {
                                    const member = members.find((item) => item.id === memberId);
                                    return member ? (
                                        <span
                                            key={memberId}
                                            className="rounded-full bg-[#edf6e8] px-2.5 py-1 text-[11px] font-medium text-[#43752d]"
                                        >
                                            {member.name}
                                        </span>
                                    ) : null;
                                })}
                            </div>
                        )}
                    </fieldset>
                    <section className="grid gap-3 border-t border-[#e6e0e8] pt-3">
                        <div>
                            <h3 className="text-xs font-semibold">Despesas compartilhadas</h3>
                            <div className="mt-1 overflow-hidden rounded-lg border border-[#ded7e1] text-xs">
                                <div className="grid grid-cols-[1fr_auto] bg-[#faf8fb] px-3 py-2 font-medium text-[#77717c]">
                                    <span>Conta, vencimento e pagamento</span>
                                    <span>Valor</span>
                                </div>
                                {expenses.length ? (
                                    expenses.map((expense) => (
                                        <SharedExpenseRow
                                            key={expense.id}
                                            expense={expense}
                                            canEdit={!!expense.canEdit}
                                            proofUploading={proofUploadingIds.includes(expense.id)}
                                            onEdit={() => onEditExpense(expense)}
                                            onProofUpload={(file) => onProofUpload(expense, file)}
                                        />
                                    ))
                                ) : (
                                    <p className="px-3 py-2 text-[#817b84]">
                                        Nenhuma despesa compartilhada.
                                    </p>
                                )}
                            </div>
                        </div>
                        <section className="grid gap-3 rounded-lg border border-[#ded7e1] bg-white p-3">
                            <div>
                                <h3 className="text-xs font-semibold">
                                    Adicionar despesa ao subgrupo
                                </h3>
                                <p className="mt-1 text-[10px] text-[#817b84]">
                                    Cada conta fica vinculada individualmente ao subgrupo.
                                </p>
                            </div>
                            {newExpenseError && (
                                <p
                                    role="alert"
                                    className="rounded border border-red-200 bg-red-50 p-2 text-[11px] text-red-800"
                                >
                                    {newExpenseError}
                                </p>
                            )}
                            <label className="grid gap-1 text-[11px] font-medium">
                                Descrição da conta
                                <input
                                    value={newExpense.description}
                                    onChange={(event) =>
                                        setNewExpense({
                                            ...newExpense,
                                            description: event.target.value,
                                        })
                                    }
                                    maxLength={255}
                                    placeholder="Ex.: Energia, internet"
                                    className="h-9 rounded-md border border-[#cfc6d1] px-2 text-xs font-normal"
                                />
                            </label>
                            <div className="grid gap-2 sm:grid-cols-2">
                                <label className="grid gap-1 text-[11px] font-medium">
                                    Valor total
                                    <input
                                        inputMode="decimal"
                                        value={newExpense.amount}
                                        onChange={(event) =>
                                            setNewExpense({
                                                ...newExpense,
                                                amount: event.target.value,
                                            })
                                        }
                                        placeholder="0,00"
                                        className="h-9 rounded-md border border-[#cfc6d1] px-2 text-xs font-normal"
                                    />
                                </label>
                                <label className="grid gap-1 text-[11px] font-medium">
                                    Data de vencimento
                                    <input
                                        type="date"
                                        value={newExpense.date}
                                        onChange={(event) =>
                                            setNewExpense({
                                                ...newExpense,
                                                date: event.target.value,
                                            })
                                        }
                                        className="h-9 rounded-md border border-[#cfc6d1] px-2 text-xs font-normal"
                                    />
                                </label>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2">
                                <label className="grid gap-1 text-[11px] font-medium">
                                    Status
                                    <SystemSelect
                                        value={newExpense.paymentStatus}
                                        onChange={(event) =>
                                            setNewExpense({
                                                ...newExpense,
                                                paymentStatus: event.target
                                                    .value as SubgroupExpenseDraft["paymentStatus"],
                                            })
                                        }
                                        className="h-9 rounded-md border border-[#cfc6d1] bg-white px-2 text-xs font-normal"
                                    >
                                        <option value="PENDING">Pendente</option>
                                        <option value="PAID">Pago</option>
                                    </SystemSelect>
                                </label>
                                {newExpense.paymentStatus === "PAID" && (
                                    <label className="grid gap-1 text-[11px] font-medium">
                                        Data do pagamento
                                        <input
                                            type="date"
                                            value={newExpense.paymentDate ?? ""}
                                            onChange={(event) =>
                                                setNewExpense({
                                                    ...newExpense,
                                                    paymentDate: event.target.value,
                                                })
                                            }
                                            className="h-9 rounded-md border border-[#cfc6d1] px-2 text-xs font-normal"
                                        />
                                    </label>
                                )}
                            </div>
                            <ExpenseRecurrenceFields
                                recurrence={newExpense.recurrence ?? null}
                                date={newExpense.date}
                                error={newExpenseError}
                                onChange={(recurrence) =>
                                    setNewExpense({ ...newExpense, recurrence })
                                }
                            />
                            <div className="grid gap-2 rounded border border-[#eee9f0] p-2">
                                <label className="flex items-center justify-between gap-2 text-[11px] font-medium">
                                    Rateio desta despesa
                                    <SystemSelect
                                        aria-label="Tipo de divisão da despesa"
                                        value={newExpense.allocations ? "CUSTOM" : "EQUAL"}
                                        onChange={(event) =>
                                            setNewExpense({
                                                ...newExpense,
                                                allocations:
                                                    event.target.value === "CUSTOM"
                                                        ? equalAllocations(
                                                              newExpense.amount,
                                                              selectedMembers
                                                          )
                                                        : undefined,
                                            })
                                        }
                                        className="h-8 rounded border border-[#cfc6d1] bg-white px-2 text-[10px]"
                                    >
                                        <option value="EQUAL">Igualitário</option>
                                        <option value="CUSTOM">Personalizado</option>
                                    </SystemSelect>
                                </label>
                                {newExpense.allocations &&
                                    selectedMembers.map((member) => {
                                        const allocation = newExpense.allocations?.find(
                                            (item) => item.participationId === member.id
                                        );
                                        return (
                                            <label
                                                key={member.id}
                                                className="flex items-center justify-between gap-2 text-[10px]"
                                            >
                                                {member.name}
                                                <span className="flex h-7 w-28 items-center rounded border border-[#cfc6d1] px-2">
                                                    R$
                                                    <input
                                                        aria-label={`Valor de ${member.name} nesta despesa`}
                                                        inputMode="decimal"
                                                        value={allocation?.amount ?? "0.00"}
                                                        onChange={(event) =>
                                                            setNewExpense({
                                                                ...newExpense,
                                                                allocations: selectedMembers.map(
                                                                    (item) => ({
                                                                        participationId: item.id,
                                                                        amount:
                                                                            item.id === member.id
                                                                                ? event.target.value
                                                                                : (newExpense.allocations?.find(
                                                                                      (part) =>
                                                                                          part.participationId ===
                                                                                          item.id
                                                                                  )?.amount ??
                                                                                  "0.00"),
                                                                    })
                                                                ),
                                                            })
                                                        }
                                                        className="ml-1 min-w-0 flex-1 border-0 bg-transparent text-right outline-none"
                                                    />
                                                </span>
                                            </label>
                                        );
                                    })}
                                {newExpense.allocations && (
                                    <p
                                        className={`text-right text-[10px] ${draftAllocationTotal === amountToCents(newExpense.amount) ? "text-[#43752d]" : "text-red-700"}`}
                                    >
                                        Divisão: {formatCurrency(draftAllocationTotal / 100)} de{" "}
                                        {formatCurrency(amountToCents(newExpense.amount) / 100)}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={addDraftExpense}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#4e812f] px-3 text-xs font-medium text-[#3e6b25] hover:bg-[#f0f7ec] disabled:opacity-50"
                            >
                                <Plus size={14} /> Adicionar esta despesa
                            </button>
                            {!!draftExpenses.length && (
                                <div
                                    className="grid gap-1"
                                    aria-label="Despesas aguardando salvamento"
                                >
                                    {draftExpenses.map((expense, index) => (
                                        <div
                                            key={`${expense.description}-${index}`}
                                            className="flex items-center justify-between gap-2 rounded bg-[#f7faf4] px-2 py-1.5 text-[10px]"
                                        >
                                            <span className="min-w-0 truncate">
                                                {expense.description} ·{" "}
                                                {formatCurrency(expense.amount)} ·{" "}
                                                {expense.allocations
                                                    ? "rateio personalizado"
                                                    : "rateio igualitário"}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Remover ${expense.description}`}
                                                onClick={() =>
                                                    onDraftExpensesChange(
                                                        draftExpenses.filter(
                                                            (_, itemIndex) => itemIndex !== index
                                                        )
                                                    )
                                                }
                                                className="rounded p-1 text-red-700 hover:bg-red-50"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                        <div className="grid gap-3 rounded-lg border border-[#ded7e1] p-3 sm:grid-cols-2">
                            <div>
                                <h3 className="mb-2 text-xs font-semibold">
                                    Resumo e divisão financeira
                                </h3>
                                <p className="text-[11px]">
                                    Total de despesas:{" "}
                                    <strong>{formatCurrency(totalCents / 100)}</strong>
                                </p>
                                <p className="mt-1 text-[11px]">
                                    Divisão:{" "}
                                    {expenses.some(
                                        (expense) => expense.allocationStrategy === "PERSONALIZADO"
                                    ) || draftExpenses.some((expense) => expense.allocations)
                                        ? "Personalizada por conta"
                                        : `Igual (${selectedMemberIds.length} ${selectedMemberIds.length === 1 ? "pessoa" : "pessoas"})`}
                                </p>
                                <div className="mt-2 grid gap-1 border-t border-[#eee9f0] pt-2">
                                    {memberTotals.map((member) => (
                                        <p
                                            key={member.id}
                                            className="flex justify-between gap-2 text-[11px]"
                                        >
                                            <span>{member.name}</span>
                                            <strong>{formatCurrency(member.cents / 100)}</strong>
                                        </p>
                                    ))}
                                    {!memberTotals.length && (
                                        <p className="text-[10px] text-[#817b84]">
                                            Selecione participantes para visualizar a divisão.
                                        </p>
                                    )}
                                </div>
                            </div>
                            <fieldset className="min-w-0">
                                <legend className="mb-2 text-xs font-semibold">
                                    Participantes
                                </legend>
                                <div className="max-h-24 space-y-1 overflow-y-auto">
                                    {selectedMemberIds.map((memberId) => {
                                        const member = members.find((item) => item.id === memberId);
                                        return member ? (
                                            <div
                                                key={memberId}
                                                className="flex items-center justify-between rounded border border-[#e6e0e8] px-2 py-1 text-[10px]"
                                            >
                                                <span>{member.name}</span>
                                                <span className="rounded bg-[#fff1c2] px-1.5 py-0.5">
                                                    Pendente
                                                </span>
                                            </div>
                                        ) : null;
                                    })}
                                    {selectedMemberIds.length === 0 && (
                                        <p className="text-[10px] text-[#817b84]">
                                            Selecione participantes para visualizar a divisão.
                                        </p>
                                    )}
                                </div>
                            </fieldset>
                        </div>
                    </section>
                    <footer className="mt-2 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-[#cfc6d1] px-4 py-2 text-sm"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving || loadingMembers || members.length === 0}
                            className="rounded-lg bg-[#4e812f] px-4 py-2 text-sm font-medium text-white hover:bg-[#3e6b25] disabled:opacity-50"
                        >
                            {saving
                                ? "Salvando…"
                                : editing
                                  ? "Salvar alterações"
                                  : "Criar subgrupo"}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}

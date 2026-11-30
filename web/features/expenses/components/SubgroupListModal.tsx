"use client";
import { Pencil, X } from "lucide-react";
import { LoadingPlaceholder } from "@/components/ui/loading-placeholder";
import type { Expense, ExpenseSubgroup } from "@/features/expenses/api/expenses.api";
import { SharedExpenseRow } from "@/features/expenses/components/SharedExpenseRow";
import {
    amountToCents,
    equalAllocations,
    formatCurrency,
} from "@/features/expenses/lib/finance-format";

export function SubgroupListModal({
    groups,
    expenses,
    loading,
    canEditGroup,
    onEdit,
    onEditExpense,
    onProofUpload,
    proofUploadingIds,
    onClose,
}: {
    groups: ExpenseSubgroup[];
    expenses: Expense[];
    loading: boolean;
    canEditGroup: (group: ExpenseSubgroup) => boolean;
    onEdit: (group: ExpenseSubgroup) => void;
    onEditExpense: (expense: Expense) => void;
    onProofUpload: (expense: Expense, file: File) => void;
    proofUploadingIds: string[];
    onClose: () => void;
}) {
    return (
        <div
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#17131a]/55 p-4"
            onMouseDown={(event) => event.target === event.currentTarget && onClose()}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="subgroup-list-title"
                className="my-auto w-full max-w-[620px] rounded-2xl bg-[#fffaff] px-6 py-5 shadow-2xl sm:px-8"
            >
                <header className="mb-4 flex items-center justify-between border-b border-[#958e98] pb-2">
                    <div>
                        <h2 id="subgroup-list-title" className="text-xl font-semibold">
                            Todos os subgrupos
                        </h2>
                        <p className="mt-1 text-xs text-[#817b84]">
                            Subgrupos das suas residências
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={onClose}
                        className="grid size-8 place-items-center rounded hover:bg-[#f1edf3]"
                    >
                        <X size={20} />
                    </button>
                </header>
                {loading ? (
                    <LoadingPlaceholder label="Carregando subgrupos…" />
                ) : groups.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#716b74]">
                        Nenhum subgrupo cadastrado nas suas residências.
                    </p>
                ) : (
                    <ul className="max-h-[55vh] space-y-3 overflow-y-auto">
                        {groups.map((group) => {
                            const canManageExpenses = canEditGroup(group);
                            const groupExpenses = expenses.filter(
                                (expense) => expense.subgroup?.id === group.id
                            );
                            const memberDetails = group.memberDetails ?? [];
                            const totalCents = groupExpenses.reduce(
                                (sum, expense) =>
                                    sum + amountToCents(expense.totalAmount ?? expense.amount),
                                0
                            );
                            const memberTotals = memberDetails.map((member) => {
                                const cents = groupExpenses.reduce((sum, expense) => {
                                    const allocation = expense.allocations?.find(
                                        (item) => item.participationId === member.id
                                    );
                                    if (allocation) return sum + amountToCents(allocation.amount);
                                    if (expense.allocationStrategy === "PERSONALIZADO") return sum;
                                    const equalShare = equalAllocations(
                                        expense.totalAmount ?? expense.amount,
                                        memberDetails
                                    ).find((item) => item.participationId === member.id);
                                    return sum + amountToCents(equalShare?.amount ?? "0");
                                }, 0);
                                return { ...member, cents };
                            });
                            const hasCustomDivision = groupExpenses.some(
                                (expense) => expense.allocationStrategy === "PERSONALIZADO"
                            );
                            return (
                                <li
                                    key={group.id}
                                    className="rounded-xl border border-[#ded7e1] bg-white p-4"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <h3 className="font-semibold">{group.name}</h3>
                                            <p className="mt-0.5 text-xs text-[#77717c]">
                                                {group.homeName}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <div
                                                aria-label={`${group.members.length} participantes`}
                                                className="flex -space-x-1.5"
                                                title={group.members.join(", ")}
                                            >
                                                {group.members.slice(0, 4).map((member, index) => (
                                                    <span
                                                        key={`${group.id}-${member}`}
                                                        className={`grid size-7 place-items-center rounded-full border-2 border-white text-[10px] font-semibold text-white ${["bg-[#4e9b31]", "bg-[#7041a1]", "bg-[#536273]", "bg-[#437eab]"][index % 4]}`}
                                                    >
                                                        {member.slice(0, 1).toUpperCase()}
                                                    </span>
                                                ))}
                                                <span className="sr-only">
                                                    {group.members.join(", ")}
                                                </span>
                                            </div>
                                            {canManageExpenses && group.canEdit && (
                                                <button
                                                    type="button"
                                                    aria-label={`Editar subgrupo ${group.name}`}
                                                    onClick={() => onEdit(group)}
                                                    className="grid size-8 place-items-center rounded-md text-[#5c5660] hover:bg-[#f1edf3]"
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs font-semibold">
                                        Despesas compartilhadas
                                    </p>
                                    <div className="mt-1 overflow-hidden rounded-lg border border-[#eee9f0] text-xs">
                                        <div className="grid grid-cols-[1fr_auto] bg-[#faf8fb] px-3 py-2 font-medium text-[#77717c]">
                                            <span>Conta, vencimento e pagamento</span>
                                            <span>Valor</span>
                                        </div>
                                        {groupExpenses.length ? (
                                            groupExpenses.map((expense) => (
                                                <SharedExpenseRow
                                                    key={expense.id}
                                                    expense={expense}
                                                    canEdit={canManageExpenses && !!expense.canEdit}
                                                    proofUploading={proofUploadingIds.includes(
                                                        expense.id
                                                    )}
                                                    onEdit={() => onEditExpense(expense)}
                                                    onProofUpload={(file) =>
                                                        onProofUpload(expense, file)
                                                    }
                                                />
                                            ))
                                        ) : (
                                            <p className="px-3 py-2 text-[#817b84]">
                                                Nenhuma despesa compartilhada.
                                            </p>
                                        )}
                                    </div>
                                    <div className="mt-3 rounded-lg border border-[#ded7e1] p-3 text-xs">
                                        <p className="mb-2 font-semibold">
                                            Resumo e divisão financeira
                                        </p>
                                        <p>
                                            Total de despesas:{" "}
                                            <strong>{formatCurrency(totalCents / 100)}</strong>
                                        </p>
                                        <p className="mt-1">
                                            Divisão:{" "}
                                            {hasCustomDivision
                                                ? "Personalizada por conta"
                                                : `Igual (${group.members.length} ${group.members.length === 1 ? "pessoa" : "pessoas"})`}
                                        </p>
                                        <div className="mt-2 grid gap-1 border-t border-[#eee9f0] pt-2 sm:grid-cols-2">
                                            {memberTotals.map((member) => (
                                                <p
                                                    key={member.id}
                                                    className="flex justify-between gap-2"
                                                >
                                                    <span>{member.name}</span>
                                                    <strong>
                                                        {formatCurrency(member.cents / 100)}
                                                    </strong>
                                                </p>
                                            ))}
                                        </div>
                                    </div>
                                    <p className="mt-2 text-xs text-[#625c66]">
                                        Integrantes:{" "}
                                        {group.members.length
                                            ? group.members.join(", ")
                                            : "Sem participantes ativos"}
                                    </p>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <footer className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg bg-[#e9e6eb] px-5 py-2 text-sm"
                    >
                        Fechar
                    </button>
                </footer>
            </section>
        </div>
    );
}

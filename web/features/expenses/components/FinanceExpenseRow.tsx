"use client";
import { useRef } from "react";
import { Bell, House, Paperclip, Pencil, Repeat2, Trash2 } from "lucide-react";
import type { Expense, ExpenseRecurrenceFrequency } from "@/features/expenses/api/expenses.api";
import { formatCurrency, formatDate, localIsoDate } from "@/features/expenses/lib/finance-format";

function recurrenceFrequencyLabel(frequency: ExpenseRecurrenceFrequency) {
    return frequency === "WEEKLY" ? "Semanal" : frequency === "YEARLY" ? "Anual" : "Mensal";
}

const expenseCellClass = "min-w-0 wrap-anywhere 2xl:px-3 2xl:py-3";
const expenseActionClass =
    "grid size-8 shrink-0 place-items-center rounded border bg-card transition-colors enabled:cursor-pointer enabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50";
const expenseActionColor = "border-muted-foreground text-foreground";

function ExpenseCellLabel({ children }: { children: string }) {
    return (
        <span
            aria-hidden="true"
            className="mb-1 block text-[10px] font-medium text-muted-foreground 2xl:hidden"
        >
            {children}
        </span>
    );
}

export function ExpenseRow({
    expense,
    onEdit,
    onDelete,
    onManageRecurrence,
    personalMode,
    canEditReminder,
    paymentUpdating,
    onTogglePaid,
    onReminder,
    proofUploading,
    onProofUpload,
}: {
    expense: Expense;
    onEdit: (expense: Expense) => void;
    onDelete: (expense: Expense) => void;
    onManageRecurrence: (expense: Expense) => void;
    personalMode: boolean;
    canEditReminder: boolean;
    paymentUpdating: boolean;
    onTogglePaid: () => void;
    onReminder: () => void;
    proofUploading: boolean;
    onProofUpload: (file: File) => void;
}) {
    const proofInput = useRef<HTMLInputElement>(null);
    const paid = expense.paymentStatus === "PAID";
    const overdue =
        expense.paymentStatus === "PENDING" &&
        !!expense.date &&
        expense.date < localIsoDate(new Date());
    const group = expense.sourceLabel ?? expense.subgroup?.nome ?? expense.homeName ?? "Casa";
    return (
        <tr
            role="row"
            className="relative grid grid-cols-2 items-start gap-x-3 gap-y-3 px-4 py-3 text-[#333039] hover:bg-[#fcf9fd] sm:grid-cols-3 2xl:table-row 2xl:p-0"
        >
            {personalMode && (
                <td role="cell" className="absolute left-4 top-3 2xl:static 2xl:px-3 2xl:py-3">
                    <input
                        type="checkbox"
                        aria-label={`Marcar ${expense.description} como paga`}
                        checked={paid}
                        disabled={paymentUpdating}
                        onChange={onTogglePaid}
                    />
                </td>
            )}
            <th
                role="rowheader"
                scope="row"
                className={`col-span-full text-xs font-semibold ${expenseCellClass} ${personalMode ? "pl-7" : ""}`}
            >
                <span className="block">{expense.description}</span>
                {expense.recurrence && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#edf6e8] px-2 py-0.5 text-[9px] font-medium text-[#43752d]">
                        <Repeat2 size={10} />{" "}
                        {recurrenceFrequencyLabel(expense.recurrence.frequency)}
                        {expense.recurrence.status === "BLOCKED" && " · precisa de atenção"}
                    </span>
                )}
                <span className="mt-0.5 block text-[10px] font-normal text-[#8b8490]">
                    {expense.scope === "PERSONAL"
                        ? "Despesa pessoal"
                        : personalMode
                          ? "Sua parte da despesa"
                          : paid
                            ? "Despesa paga"
                            : "Despesa da casa"}
                </span>
            </th>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Categoria</ExpenseCellLabel>
                <span className="inline-flex max-w-full items-center gap-1.5 text-[#4f7ba2]">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e9f1fb]">
                        <House size={13} />
                    </span>
                    <span className="min-w-0">{group}</span>
                </span>
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Pago por</ExpenseCellLabel>
                {paid && expense.paidBy ? (
                    <span className="inline-flex max-w-full items-center gap-1.5 text-[#79737c]">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#4f90cb] text-[10px] text-white">
                            {expense.paidBy.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0">{expense.paidBy}</span>
                    </span>
                ) : (
                    <span className="text-[#aaa4ad]">—</span>
                )}
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Data</ExpenseCellLabel>
                {formatDate(expense.date)}
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Valor</ExpenseCellLabel>
                <span className="font-medium">{formatCurrency(expense.amount)}</span>
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Vencimento</ExpenseCellLabel>
                <span className={overdue ? "font-semibold text-red-600" : "font-medium"}>
                    {formatDate(expense.date)}
                </span>
                {overdue && <span className="mt-0.5 block text-[10px] text-red-600">Atrasada</span>}
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Status</ExpenseCellLabel>
                <span
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-medium ${paid ? "bg-[#e8f3e8] text-[#4a8b45]" : "bg-[#fff2cb] text-[#bd7a00]"}`}
                >
                    {paid ? "Pago" : "Pendente"}
                </span>
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Comprovante</ExpenseCellLabel>
                <div className="flex flex-wrap items-center gap-1 2xl:flex-col">
                    {expense.canEdit && (
                        <>
                            <input
                                ref={proofInput}
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                                className="sr-only"
                                tabIndex={-1}
                                aria-label={`Selecionar comprovante para ${expense.description}`}
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    if (file) onProofUpload(file);
                                    event.target.value = "";
                                }}
                            />
                            <button
                                type="button"
                                aria-label={`Anexar comprovante para ${expense.description}`}
                                disabled={proofUploading}
                                onClick={() => proofInput.current?.click()}
                                className={`${expenseActionClass} ${expenseActionColor}`}
                            >
                                <Paperclip size={15} />
                            </button>
                        </>
                    )}
                    {!!expense.proofs?.length && (
                        <div className="flex min-w-0 flex-wrap items-center gap-1 2xl:justify-center">
                            {expense.proofs.map((proof, index) => (
                                <a
                                    key={proof.id}
                                    href={proof.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`Visualizar comprovante ${index + 1} de ${expense.description}`}
                                    className="rounded bg-[#edf6e8] px-1.5 py-1 text-[9px] font-medium text-[#43752d]"
                                >
                                    {proof.type}
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </td>
            <td role="cell" className={expenseCellClass}>
                <ExpenseCellLabel>Lembrete</ExpenseCellLabel>
                <button
                    type="button"
                    disabled={!canEditReminder && !expense.reminder}
                    aria-label={
                        expense.reminder
                            ? `Visualizar lembrete de ${expense.description}`
                            : `Adicionar lembrete para ${expense.description}`
                    }
                    onClick={onReminder}
                    className={`${expenseActionClass} 2xl:mx-auto ${expense.reminder ? "border-primary text-primary" : expenseActionColor}`}
                >
                    <Bell size={15} />
                </button>
            </td>
            <td role="cell" className={expenseCellClass}>
                {(expense.canEdit || expense.recurrence?.canManage) && (
                    <>
                        <ExpenseCellLabel>Ações</ExpenseCellLabel>
                        <div className="flex flex-wrap gap-1.5 2xl:justify-center">
                            {expense.recurrence?.canManage && (
                                <button
                                    type="button"
                                    aria-label={`Gerenciar repetição de ${expense.description}`}
                                    onClick={() => onManageRecurrence(expense)}
                                    className={`${expenseActionClass} ${expenseActionColor}`}
                                >
                                    <Repeat2 size={14} />
                                </button>
                            )}
                            {expense.canEdit && (
                                <>
                                    <button
                                        type="button"
                                        aria-label={`Editar ${expense.description}`}
                                        onClick={() => onEdit(expense)}
                                        className={`${expenseActionClass} ${expenseActionColor}`}
                                    >
                                        <Pencil size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Excluir ${expense.description}`}
                                        onClick={() => onDelete(expense)}
                                        className={`${expenseActionClass} border-destructive/65 text-destructive enabled:hover:border-destructive`}
                                    >
                                        <Trash2 size={15} aria-hidden="true" />
                                    </button>
                                </>
                            )}
                        </div>
                    </>
                )}
            </td>
        </tr>
    );
}

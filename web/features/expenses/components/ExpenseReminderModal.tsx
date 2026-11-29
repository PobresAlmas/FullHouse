"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Bell, Trash2, X } from "lucide-react";
import { SystemSelect } from "@/components/ui/system-select";
import { SystemSwitch } from "@/components/ui/system-switch";
import { deleteExpenseReminder, saveExpenseReminder } from "@/features/expenses/api/expenses.api";
import type { Expense, ExpenseReminder } from "@/features/expenses/api/expenses.api";
import { getErrorMessage } from "@/features/expenses/lib/finance-format";

export function ExpenseReminderModal({
    mode,
    expenseId,
    expenses,
    canEditExpense,
    onModeChange,
    onClose,
    onSaved,
    onDeleted,
}: {
    mode: "create" | "view" | "edit";
    expenseId: string | null;
    expenses: Expense[];
    canEditExpense: (expense: Expense) => boolean;
    onModeChange: (mode: "view" | "edit", expenseId: string) => void;
    onClose: () => void;
    onSaved: (expenseId: string, reminder: ExpenseReminder | null) => void;
    onDeleted: (expenseId: string) => void;
}) {
    const [selectedId, setSelectedId] = useState(
        expenseId ??
            expenses.find((expense) => !expense.reminder && canEditExpense(expense))?.id ??
            ""
    );
    const selectedExpense = expenses.find((expense) => expense.id === selectedId) ?? null;
    const selectedReminder = selectedExpense?.reminder ?? null;
    const canEditSelectedExpense = selectedExpense ? canEditExpense(selectedExpense) : false;
    const [remindAt, setRemindAt] = useState(() => {
        const current = mode !== "create" ? selectedReminder?.remindAt : undefined;
        if (!current) return "";
        const date = new Date(current);
        date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
        return date.toISOString().slice(0, 16);
    });
    const [message, setMessage] = useState(
        mode === "edit" ? (selectedReminder?.message ?? "") : ""
    );
    const [enabled, setEnabled] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState("");

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedExpense || !canEditSelectedExpense) {
            setError("Selecione uma despesa para vincular o lembrete.");
            return;
        }
        if (enabled && !remindAt) {
            setError("Informe a data e o horário do lembrete.");
            return;
        }
        setSaving(true);
        setError("");
        try {
            const reminder = await saveExpenseReminder(selectedExpense.id, {
                remindAt: new Date(remindAt).toISOString(),
                message: message.trim() || undefined,
                enabled,
            });
            onSaved(selectedExpense.id, reminder);
        } catch (saveError: unknown) {
            setError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function confirmRemoveReminder() {
        if (!selectedExpense) return;
        setDeleting(true);
        setError("");
        try {
            await deleteExpenseReminder(selectedExpense.id);
            onDeleted(selectedExpense.id);
        } catch (deleteError: unknown) {
            setError(getErrorMessage(deleteError));
        } finally {
            setDeleting(false);
        }
    }

    const viewOnly = mode === "view" && !!selectedReminder && !confirmDelete;
    return (
        <div
            className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-[#17131a]/55 p-4"
            onMouseDown={(event) => event.target === event.currentTarget && onClose()}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="reminder-modal-title"
                className="my-auto w-full max-w-[540px] rounded-2xl bg-[#fffaff] px-6 py-5 shadow-2xl sm:px-8"
            >
                <header className="mb-5 flex items-center justify-between border-b border-[#958e98] pb-2">
                    <h2 id="reminder-modal-title" className="text-lg font-semibold">
                        {confirmDelete
                            ? "Excluir lembrete?"
                            : viewOnly
                              ? "Visualizar lembrete"
                              : mode === "edit"
                                ? "Editar lembrete"
                                : "Adicionar lembrete"}
                    </h2>
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={onClose}
                        className="grid size-8 place-items-center rounded hover:bg-[#f1edf3]"
                    >
                        <X size={19} />
                    </button>
                </header>
                {error && (
                    <p
                        role="alert"
                        className="mb-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-800"
                    >
                        {error}
                    </p>
                )}
                {confirmDelete ? (
                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="grid size-9 place-items-center rounded-full bg-[#ffe0df] text-red-700">
                                <Trash2 size={17} />
                            </span>
                            <div>
                                <p className="font-semibold">Excluir lembrete?</p>
                                <p className="text-xs text-[#716b74]">
                                    Esta ação não pode ser desfeita.
                                </p>
                            </div>
                        </div>
                        <div className="rounded-lg bg-[#ffe2df] p-3 text-xs text-red-800">
                            Este lembrete será removido e você não receberá mais avisos para esta
                            conta.
                        </div>
                        <footer className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(false)}
                                className="rounded-lg border border-[#4e812f] px-4 py-2 text-sm text-[#3e6b25]"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={() => void confirmRemoveReminder()}
                                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                            >
                                {deleting ? "Excluindo…" : "Excluir"}
                            </button>
                        </footer>
                    </div>
                ) : viewOnly ? (
                    <div>
                        <div className="mb-5 flex items-center gap-3 rounded-lg bg-[#edf6e8] p-3 text-[#43752d]">
                            <Bell size={20} />
                            <div>
                                <strong className="block text-sm">Detalhes do lembrete</strong>
                                <span className="text-xs">
                                    Informações do lembrete desta despesa.
                                </span>
                            </div>
                        </div>
                        <dl className="grid gap-4 text-sm">
                            <div>
                                <dt className="text-xs font-semibold">Despesa</dt>
                                <dd className="mt-1 font-medium">{selectedExpense?.description}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold">Quando</dt>
                                <dd className="mt-1">
                                    {new Intl.DateTimeFormat("pt-BR", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                    }).format(new Date(selectedReminder.remindAt))}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold">Mensagem</dt>
                                <dd className="mt-1 rounded-lg border border-[#ddd6df] p-3">
                                    {selectedReminder.message || "Sem mensagem adicional."}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold">Status</dt>
                                <dd className="mt-1 inline-flex rounded-full bg-[#e2f2dc] px-2.5 py-1 text-xs text-[#43752d]">
                                    Ativo
                                </dd>
                            </div>
                        </dl>
                        <footer className="mt-6 flex flex-wrap justify-end gap-2">
                            {canEditSelectedExpense && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => onModeChange("edit", selectedExpense!.id)}
                                        className="rounded-lg border border-[#cfc6d1] px-4 py-2 text-sm"
                                    >
                                        Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(true)}
                                        className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700"
                                    >
                                        Excluir
                                    </button>
                                </>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-lg bg-[#e9e6eb] px-4 py-2 text-sm"
                            >
                                Fechar
                            </button>
                        </footer>
                    </div>
                ) : (
                    <form onSubmit={submit} className="grid gap-4">
                        <div className="flex items-center gap-3 rounded-lg bg-[#edf6e8] p-3 text-[#43752d]">
                            <Bell size={20} />
                            <div>
                                <strong className="block text-sm">
                                    {mode === "edit" ? "Editar lembrete" : "Adicionar lembrete"}
                                </strong>
                                <span className="text-xs">
                                    Configure um lembrete para esta despesa.
                                </span>
                            </div>
                        </div>
                        <label className="grid gap-1.5 text-xs font-semibold">
                            Despesa
                            <SystemSelect
                                required
                                value={selectedId}
                                disabled={!!expenseId || mode === "edit"}
                                onChange={(event) => setSelectedId(event.target.value)}
                                className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal"
                            >
                                <option value="">Selecione uma despesa</option>
                                {expenses
                                    .filter(
                                        (expense) =>
                                            mode !== "create" ||
                                            (!expense.reminder && canEditExpense(expense))
                                    )
                                    .map((expense) => (
                                        <option key={expense.id} value={expense.id}>
                                            {expense.description}
                                        </option>
                                    ))}
                            </SystemSelect>
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="grid gap-1.5 text-xs font-semibold">
                                Data do lembrete
                                <input
                                    required={enabled}
                                    type="date"
                                    value={remindAt.slice(0, 10)}
                                    onChange={(event) =>
                                        setRemindAt(
                                            `${event.target.value}T${remindAt.slice(11, 16) || "09:00"}`
                                        )
                                    }
                                    className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal"
                                />
                            </label>
                            <label className="grid gap-1.5 text-xs font-semibold">
                                Horário
                                <input
                                    required={enabled}
                                    type="time"
                                    value={remindAt.slice(11, 16)}
                                    onChange={(event) =>
                                        setRemindAt(
                                            `${remindAt.slice(0, 10)}T${event.target.value}`
                                        )
                                    }
                                    className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal"
                                />
                            </label>
                        </div>
                        <label className="grid gap-1.5 text-xs font-semibold">
                            Mensagem (opcional)
                            <textarea
                                maxLength={200}
                                value={message}
                                onChange={(event) => setMessage(event.target.value)}
                                placeholder="Escreva uma mensagem para lembrar do pagamento"
                                className="min-h-20 resize-y rounded-md border border-[#cfc6d1] bg-white px-3 py-2 text-sm font-normal"
                            />
                            <span className="text-right text-[10px] font-normal text-[#817b84]">
                                {message.length}/200
                            </span>
                        </label>
                        <label className="flex items-center justify-between rounded-lg border border-[#e3dce6] p-3 text-sm">
                            <span>
                                <strong className="block">Receber notificação</strong>
                                <small className="text-xs text-[#817b84]">
                                    Você será notificado na data e horário escolhidos.
                                </small>
                            </span>
                            <SystemSwitch
                                label="Receber notificação"
                                checked={enabled}
                                onCheckedChange={setEnabled}
                            />
                        </label>
                        <footer className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-lg bg-[#e9e6eb] px-4 py-2 text-sm"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={saving || !selectedId}
                                className="rounded-lg bg-[#25811c] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                            >
                                {saving
                                    ? "Salvando…"
                                    : mode === "edit"
                                      ? "Salvar lembrete"
                                      : "Salvar lembrete"}
                            </button>
                        </footer>
                    </form>
                )}
            </section>
        </div>
    );
}

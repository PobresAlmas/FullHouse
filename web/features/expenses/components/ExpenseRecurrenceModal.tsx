"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Repeat2, X } from "lucide-react";
import {
    endExpenseRecurrence,
    updateExpenseRecurrence,
} from "@/features/expenses/api/expenses.api";
import type { Expense } from "@/features/expenses/api/expenses.api";
import {
    amountToCents,
    equalAllocations,
    formatCurrency,
    formatDate,
    getErrorMessage,
    isValidDate,
    recurrenceFrequencyLabel,
} from "@/features/expenses/lib/finance-format";

export function ExpenseRecurrenceModal({
    expense,
    members,
    onClose,
    onSaved,
    onEnded,
}: {
    expense: Expense;
    members: { id: string; name: string }[];
    onClose: () => void;
    onSaved: (recurrence: NonNullable<Expense["recurrence"]>) => void;
    onEnded: (id: string) => void;
}) {
    const series = expense.recurrence!;
    const savedAllocations = Array.isArray(series.allocations)
        ? series.allocations
        : (expense.allocations ?? []);
    const [description, setDescription] = useState(series.description ?? expense.description);
    const [amount, setAmount] = useState(series.amount ?? expense.totalAmount ?? expense.amount);
    const [endDate, setEndDate] = useState(series.endDate ?? "");
    const [custom, setCustom] = useState(series.allocationStrategy === "PERSONALIZADO");
    const [allocations, setAllocations] = useState(() =>
        members.map((member) => ({
            participationId: member.id,
            amount:
                savedAllocations.find((item) => item.participationId === member.id)?.amount ??
                "0.00",
        }))
    );
    const [assumeResponsibility, setAssumeResponsibility] = useState(false);
    const [confirmEnding, setConfirmEnding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const allocationCents = allocations.reduce((sum, item) => sum + amountToCents(item.amount), 0);
    const isEnded = series.manuallyEnded;
    const blockedMessage =
        series.blockedReason === "CREATOR_ACCESS_LOST"
            ? "O criador perdeu acesso à casa. Um gestor precisa assumir a responsabilidade."
            : series.blockedReason === "ALLOCATION_INVALID"
              ? "O rateio não corresponde aos participantes ativos. Revise a divisão."
              : series.blockedReason === "NO_ACTIVE_PARTICIPANTS"
                ? "Não há participantes ativos para gerar as próximas despesas."
                : "A série está pausada. Revise o acesso e o rateio.";

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        if (!description.trim() || amountToCents(amount) <= 0) {
            setError("Informe uma descrição e um valor válido.");
            return;
        }
        if (endDate && (!isValidDate(endDate) || endDate < series.startDate)) {
            setError("A data final deve ser igual ou posterior ao primeiro vencimento.");
            return;
        }
        if (custom && (allocationCents !== amountToCents(amount) || allocations.length === 0)) {
            setError("A divisão precisa somar exatamente o valor da despesa.");
            return;
        }
        setSaving(true);
        try {
            const updated = await updateExpenseRecurrence(series.id, {
                description: description.trim(),
                amount: amount.replace(",", "."),
                endDate: endDate || null,
                allocations: custom
                    ? allocations.map((item) => ({
                          ...item,
                          amount: item.amount.replace(",", "."),
                      }))
                    : null,
                ...(assumeResponsibility ? { assumeResponsibility: true } : {}),
            });
            onSaved({ ...series, ...updated });
        } catch (saveError: unknown) {
            setError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function end() {
        setSaving(true);
        setError("");
        try {
            await endExpenseRecurrence(series.id);
            onEnded(series.id);
        } catch (endError: unknown) {
            setError(getErrorMessage(endError));
            setConfirmEnding(false);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-[#17131a]/55 p-4">
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="recurrence-modal-title"
                className="my-auto w-full max-w-[520px] rounded-2xl bg-card p-5 text-foreground shadow-2xl sm:p-7"
            >
                <header className="mb-4 flex items-center justify-between border-b border-border pb-3">
                    <div>
                        <h2 id="recurrence-modal-title" className="text-lg font-semibold">
                            Gerenciar repetição
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Repeat2 size={13} /> {recurrenceFrequencyLabel(series.frequency)} ·
                            início em {formatDate(series.startDate)}
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={onClose}
                        className="grid size-8 place-items-center rounded hover:bg-accent"
                    >
                        <X size={18} />
                    </button>
                </header>
                <p className="mb-4 rounded-lg bg-accent/60 px-3 py-2 text-xs text-muted-foreground">
                    As alterações valem somente para ocorrências que ainda não foram criadas. As
                    despesas existentes, pagamentos e comprovantes permanecem como estão.
                </p>
                {series.status === "BLOCKED" && (
                    <p
                        role="status"
                        className="mb-4 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900"
                    >
                        A repetição está pausada e precisa de atenção. {blockedMessage}
                    </p>
                )}
                <p className="mb-3 text-xs text-muted-foreground">
                    Estado:{" "}
                    {series.status === "ACTIVE"
                        ? "Ativa"
                        : series.status === "BLOCKED"
                          ? "Pausada"
                          : "Encerrada"}
                    {series.manuallyEnded ? " manualmente" : ""}
                </p>
                <form onSubmit={save} className="grid gap-3">
                    {error && (
                        <p
                            role="alert"
                            className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800"
                        >
                            {error}
                        </p>
                    )}
                    <label className="grid gap-1 text-xs font-medium">
                        Descrição
                        <input
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            maxLength={255}
                            className="h-10 rounded-md border border-border bg-background px-3 text-sm font-normal"
                        />
                    </label>
                    <label className="grid gap-1 text-xs font-medium">
                        Valor
                        <input
                            inputMode="decimal"
                            value={amount}
                            onChange={(event) => setAmount(event.target.value)}
                            className="h-10 rounded-md border border-border bg-background px-3 text-sm font-normal"
                        />
                    </label>
                    <label className="grid gap-1 text-xs font-medium">
                        Repetir até (opcional)
                        <input
                            type="date"
                            min={series.startDate}
                            value={endDate}
                            onChange={(event) => setEndDate(event.target.value)}
                            className="h-10 rounded-md border border-border bg-background px-3 text-sm font-normal"
                        />
                    </label>
                    {custom && members.length > 0 && (
                        <fieldset className="grid gap-2 rounded-lg border border-border p-3">
                            <legend className="px-1 text-xs font-medium">Rateio futuro</legend>
                            {members.map((member) => (
                                <label
                                    key={member.id}
                                    className="flex items-center justify-between gap-3 text-xs"
                                >
                                    {member.name}
                                    <input
                                        inputMode="decimal"
                                        value={
                                            allocations.find(
                                                (item) => item.participationId === member.id
                                            )?.amount ?? "0.00"
                                        }
                                        onChange={(event) =>
                                            setAllocations((items) =>
                                                items.map((item) =>
                                                    item.participationId === member.id
                                                        ? { ...item, amount: event.target.value }
                                                        : item
                                                )
                                            )
                                        }
                                        className="h-8 w-28 rounded border border-border bg-background px-2 text-right"
                                    />
                                </label>
                            ))}
                            <p
                                className={`text-right text-[10px] ${allocationCents === amountToCents(amount) ? "text-primary" : "text-destructive"}`}
                            >
                                Total dividido: {formatCurrency(allocationCents / 100)}
                            </p>
                            <button
                                type="button"
                                onClick={() => setCustom(false)}
                                className="justify-self-start text-[11px] font-medium text-primary hover:underline"
                            >
                                Usar rateio igualitário
                            </button>
                        </fieldset>
                    )}
                    {!custom && members.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setAllocations(equalAllocations(amount, members));
                                setCustom(true);
                            }}
                            className="justify-self-start text-[11px] font-medium text-primary hover:underline"
                        >
                            Configurar rateio personalizado
                        </button>
                    )}
                    {series.blockedReason === "CREATOR_ACCESS_LOST" && (
                        <label className="flex items-center gap-2 text-xs">
                            <input
                                type="checkbox"
                                checked={assumeResponsibility}
                                onChange={(event) => setAssumeResponsibility(event.target.checked)}
                            />
                            Assumir a responsabilidade por esta repetição
                        </label>
                    )}
                    {confirmEnding ? (
                        <div className="grid gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs">
                            <p>
                                Encerrar impede novas despesas da série. As ocorrências já criadas
                                serão mantidas.
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => setConfirmEnding(false)}
                                    className="h-8 rounded-md border border-border px-3"
                                >
                                    Voltar
                                </button>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => void end()}
                                    className="h-8 rounded-md bg-destructive px-3 font-medium text-white"
                                >
                                    {saving ? "Encerrando…" : "Confirmar encerramento"}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <footer className="mt-2 flex flex-wrap justify-between gap-2">
                            <button
                                type="button"
                                disabled={saving || isEnded}
                                onClick={() => setConfirmEnding(true)}
                                className="h-9 rounded-md border border-destructive/60 px-3 text-xs font-medium text-destructive disabled:opacity-50"
                            >
                                Encerrar repetição
                            </button>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="h-9 rounded-md border border-border px-3 text-xs"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving || isEnded}
                                    className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                                >
                                    {saving ? "Salvando…" : "Salvar alterações"}
                                </button>
                            </div>
                        </footer>
                    )}
                </form>
            </section>
        </div>
    );
}

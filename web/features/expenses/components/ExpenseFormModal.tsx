"use client";

import { useRef } from "react";
import type { FormEvent } from "react";
import { CalendarDays, Check, Paperclip, Repeat2, Trash2, X } from "lucide-react";
import { SystemSelect } from "@/components/ui/system-select";
import type {
    CreateExpenseInput,
    Expense,
    ExpenseHome,
    ExpenseRecurrenceFrequency,
    ExpenseScope,
    ExpenseSubgroup,
} from "@/features/expenses/api/expenses.api";
import {
    amountToCents,
    equalAllocations,
    formatCurrency,
    isValidDate,
    recurrenceFrequencyLabel,
} from "@/features/expenses/lib/finance-format";

type FormState = CreateExpenseInput;

export function ExpenseRecurrenceFields({
    recurrence,
    date,
    error,
    onChange,
}: {
    recurrence: CreateExpenseInput["recurrence"];
    date: string;
    error: string;
    onChange: (recurrence: CreateExpenseInput["recurrence"]) => void;
}) {
    const invalidEnd =
        recurrence?.endDate && (!isValidDate(recurrence.endDate) || recurrence.endDate < date);
    return (
        <section className="grid gap-2 rounded-lg border border-[#e3dce6] bg-[#faf8fb] p-3">
            <label className="grid gap-1.5 text-xs font-medium">
                Repetição
                <SystemSelect
                    aria-label="Repetição"
                    value={recurrence?.frequency ?? "NONE"}
                    onChange={(event) =>
                        onChange(
                            event.target.value === "NONE"
                                ? null
                                : {
                                      frequency: event.target.value as ExpenseRecurrenceFrequency,
                                      endDate: "",
                                  }
                        )
                    }
                    className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal outline-none focus:border-[#65a34b]"
                >
                    <option value="NONE">Não repetir</option>
                    <option value="WEEKLY">Semanalmente</option>
                    <option value="MONTHLY">Mensalmente</option>
                    <option value="YEARLY">Anualmente</option>
                </SystemSelect>
            </label>
            {recurrence && (
                <label className="grid gap-1.5 text-xs font-medium">
                    Repetir até (opcional)
                    <input
                        type="date"
                        aria-label="Repetir até (opcional)"
                        aria-describedby="expense-recurrence-end-help"
                        value={recurrence.endDate ?? ""}
                        min={date || undefined}
                        aria-invalid={Boolean(invalidEnd)}
                        onChange={(event) =>
                            onChange({ ...recurrence, endDate: event.target.value })
                        }
                        className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal outline-none focus:border-[#65a34b]"
                    />
                    <span
                        id="expense-recurrence-end-help"
                        className="text-[10px] font-normal text-[#817b84]"
                    >
                        Deixe em branco para repetir sem data final.
                    </span>
                    {invalidEnd && (
                        <span role="alert" className="text-[11px] font-medium text-red-700">
                            A data final deve ser igual ou posterior ao primeiro vencimento.
                        </span>
                    )}
                    {error && invalidEnd && <span className="sr-only">{error}</span>}
                </label>
            )}
        </section>
    );
}

export function ExpenseModal({
    mode,
    expense,
    form,
    scope,
    homes,
    subgroups,
    saving,
    error,
    proofUploading,
    onProofUpload,
    onChange,
    onClose,
    onDelete,
    onManageRecurrence,
    onSubmit,
}: {
    mode: "create" | "edit";
    expense: Expense | null;
    form: FormState;
    scope: ExpenseScope;
    homes: ExpenseHome[];
    subgroups: ExpenseSubgroup[];
    saving: boolean;
    error: string;
    proofUploading: boolean;
    onProofUpload: (file: File) => void;
    onChange: (form: FormState) => void;
    onClose: () => void;
    onDelete?: () => void;
    onManageRecurrence: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
    const proofInput = useRef<HTMLInputElement>(null);
    const subgroup = subgroups.find((item) => item.id === form.subgroupId);
    const subgroupMembers = subgroup?.memberDetails ?? [];
    const allocationTotal = (form.allocations ?? []).reduce(
        (sum, allocation) => sum + amountToCents(allocation.amount),
        0
    );
    const allocationDifference = amountToCents(form.amount) - allocationTotal;
    const editing = mode === "edit";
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
                aria-labelledby="expense-modal-title"
                className="my-auto w-full max-w-[590px] rounded-2xl bg-[#fffaff] px-6 py-5 shadow-2xl sm:px-8"
            >
                <header className="mb-5 flex items-center justify-between border-b border-[#958e98] pb-2">
                    <h2 id="expense-modal-title" className="text-xl font-semibold">
                        {editing ? expense?.description : "Nova despesa"}
                    </h2>
                    <div className="flex items-center gap-2">
                        {editing && (
                            <button
                                type="button"
                                aria-label="Excluir despesa"
                                onClick={onDelete}
                                className="grid size-8 place-items-center rounded text-destructive transition-colors hover:bg-destructive/15"
                            >
                                <Trash2 size={18} aria-hidden="true" />
                            </button>
                        )}
                        <button
                            type="button"
                            aria-label="Fechar"
                            onClick={onClose}
                            className="grid size-8 place-items-center rounded text-[#514c56] hover:bg-[#f1edf3]"
                        >
                            <X size={20} />
                        </button>
                    </div>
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
                    {editing && expense?.recurrence && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-accent/40 px-3 py-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <Repeat2 size={13} /> Parte de uma repetição{" "}
                                {recurrenceFrequencyLabel(
                                    expense.recurrence.frequency
                                ).toLowerCase()}
                                .
                            </span>
                            {expense.recurrence.canManage && (
                                <button
                                    type="button"
                                    onClick={onManageRecurrence}
                                    className="font-medium text-primary hover:underline"
                                >
                                    Gerenciar repetição
                                </button>
                            )}
                        </div>
                    )}
                    {scope === "HOME" && homes.length > 1 && (
                        <label className="grid max-w-[360px] gap-1.5 text-xs font-medium">
                            Casa
                            <SystemSelect
                                required
                                value={form.homeId ?? ""}
                                onChange={(event) => {
                                    const homeId = event.target.value;
                                    const selectedSubgroup = subgroups.find(
                                        (item) => item.id === form.subgroupId
                                    );
                                    onChange({
                                        ...form,
                                        homeId,
                                        ...(selectedSubgroup?.homeId !== homeId
                                            ? { subgroupId: "" }
                                            : {}),
                                    });
                                }}
                                className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-sm font-normal outline-none focus:border-[#65a34b] focus:ring-2 focus:ring-[#65a34b]/20"
                            >
                                {homes.map((home) => (
                                    <option key={home.id} value={home.id}>
                                        {home.name}
                                    </option>
                                ))}
                            </SystemSelect>
                        </label>
                    )}
                    <label className="grid gap-1.5 text-xs font-medium">
                        <span>
                            Descrição <span className="text-red-600">*</span>
                        </span>
                        <input
                            autoFocus
                            required
                            maxLength={255}
                            value={form.description}
                            onChange={(event) =>
                                onChange({ ...form, description: event.target.value })
                            }
                            placeholder="Digite o nome da despesa"
                            aria-invalid={!!error && !form.description.trim()}
                            className={`h-10 rounded-md border ${error && !form.description.trim() ? "border-red-500" : "border-[#cfc6d1]"} bg-white px-3 text-sm font-normal outline-none focus:border-[#65a34b] focus:ring-2 focus:ring-[#65a34b]/20`}
                        />
                    </label>

                    <label className="grid max-w-[250px] gap-1.5 text-xs font-medium">
                        <span>
                            Valor total da despesa <span className="text-red-600">*</span>
                        </span>
                        <span
                            className={`flex h-10 items-center rounded-md border ${error && (!form.amount || amountToCents(form.amount) <= 0) ? "border-red-500" : "border-[#cfc6d1]"} bg-white px-3 text-sm font-normal text-[#605a64]`}
                        >
                            R$
                            <input
                                required
                                inputMode="decimal"
                                value={form.amount}
                                onChange={(event) =>
                                    onChange({ ...form, amount: event.target.value })
                                }
                                placeholder="0,00"
                                className="ml-2 min-w-0 flex-1 border-0 bg-transparent outline-none"
                            />
                        </span>
                    </label>

                    {scope === "HOME" && (
                        <label className="grid max-w-[360px] gap-1.5 text-xs font-medium">
                            Subgrupo / Categoria (opcional)
                            <SystemSelect
                                value={form.subgroupId ?? ""}
                                onChange={(event) => {
                                    const subgroupId = event.target.value;
                                    const selectedSubgroup = subgroups.find(
                                        (item) => item.id === subgroupId
                                    );
                                    onChange({
                                        ...form,
                                        subgroupId: subgroupId || null,
                                        allocations: undefined,
                                        ...(selectedSubgroup
                                            ? { homeId: selectedSubgroup.homeId }
                                            : {}),
                                    });
                                }}
                                className="h-9 rounded-full border border-[#cfc6d1] bg-white px-3 text-xs font-normal outline-none focus:border-[#65a34b]"
                            >
                                <option value="">Sem subgrupo</option>
                                {subgroups.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name} · {item.homeName}
                                    </option>
                                ))}
                            </SystemSelect>
                            {subgroup && (
                                <span className="font-normal text-[#716b74]">
                                    Participantes: {subgroup.members.join(", ")}
                                </span>
                            )}
                        </label>
                    )}

                    {scope === "HOME" && subgroup && subgroupMembers.length > 0 && (
                        <section className="grid gap-3 rounded-xl border border-[#ded7e1] bg-white p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-xs font-semibold">Divisão da despesa</h3>
                                    <p className="mt-0.5 text-[10px] text-[#817b84]">
                                        Ajuste quanto cada integrante deve pagar.
                                    </p>
                                </div>
                                <SystemSelect
                                    aria-label="Tipo de divisão"
                                    value={form.allocations ? "CUSTOM" : "EQUAL"}
                                    onChange={(event) =>
                                        onChange({
                                            ...form,
                                            allocations:
                                                event.target.value === "CUSTOM"
                                                    ? equalAllocations(form.amount, subgroupMembers)
                                                    : undefined,
                                        })
                                    }
                                    className="h-9 rounded-md border border-[#cfc6d1] bg-white px-2 text-xs"
                                >
                                    <option value="EQUAL">Divisão igualitária</option>
                                    <option value="CUSTOM">Personalizar valores</option>
                                </SystemSelect>
                            </div>
                            {form.allocations && (
                                <div className="grid gap-2">
                                    {subgroupMembers.map((member) => {
                                        const allocation = form.allocations?.find(
                                            (item) => item.participationId === member.id
                                        );
                                        return (
                                            <label
                                                key={member.id}
                                                className="flex items-center justify-between gap-3 rounded-lg border border-[#eee9f0] px-3 py-2 text-xs"
                                            >
                                                <span>{member.name}</span>
                                                <span className="flex h-8 w-32 items-center rounded border border-[#cfc6d1] px-2 text-[#716b74]">
                                                    R$
                                                    <input
                                                        aria-label={`Valor de ${member.name}`}
                                                        inputMode="decimal"
                                                        value={allocation?.amount ?? "0.00"}
                                                        onChange={(event) =>
                                                            onChange({
                                                                ...form,
                                                                allocations: subgroupMembers.map(
                                                                    (item) => {
                                                                        const current =
                                                                            form.allocations?.find(
                                                                                (value) =>
                                                                                    value.participationId ===
                                                                                    item.id
                                                                            );
                                                                        return {
                                                                            participationId:
                                                                                item.id,
                                                                            amount:
                                                                                item.id ===
                                                                                member.id
                                                                                    ? event.target
                                                                                          .value
                                                                                    : (current?.amount ??
                                                                                      "0.00"),
                                                                        };
                                                                    }
                                                                ),
                                                            })
                                                        }
                                                        className="ml-1 min-w-0 flex-1 border-0 bg-transparent text-right outline-none"
                                                    />
                                                </span>
                                            </label>
                                        );
                                    })}
                                    <p
                                        className={`text-right text-[11px] ${allocationDifference === 0 ? "text-[#43752d]" : "text-red-700"}`}
                                    >
                                        {allocationDifference === 0
                                            ? "Divisão totalizada"
                                            : `${allocationDifference > 0 ? "Falta dividir " : "Valor excedente "}${formatCurrency(Math.abs(allocationDifference) / 100)}`}
                                    </p>
                                </div>
                            )}
                        </section>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="grid gap-1.5 text-xs font-medium">
                            <span>
                                Data de vencimento <span className="text-red-600">*</span>
                            </span>
                            <span
                                className={`flex h-10 items-center gap-2 rounded-md border ${error && (!form.date || !isValidDate(form.date)) ? "border-red-500" : "border-[#cfc6d1]"} bg-white px-2.5`}
                            >
                                <CalendarDays size={15} className="text-[#8d8690]" />
                                <input
                                    required
                                    type="date"
                                    value={form.date}
                                    onChange={(event) =>
                                        onChange({ ...form, date: event.target.value })
                                    }
                                    className="min-w-0 flex-1 bg-transparent text-xs font-normal outline-none"
                                />
                            </span>
                        </label>
                        <label className="grid gap-1.5 text-xs font-medium">
                            Status do pagamento
                            <SystemSelect
                                required
                                value={form.paymentStatus}
                                onChange={(event) =>
                                    onChange({
                                        ...form,
                                        paymentStatus: event.target
                                            .value as FormState["paymentStatus"],
                                    })
                                }
                                className="h-10 rounded-md border border-[#cfc6d1] bg-white px-3 text-xs font-normal outline-none focus:border-[#65a34b]"
                            >
                                <option value="PENDING">Pendente</option>
                                <option value="PAID">Pago</option>
                            </SystemSelect>
                        </label>
                    </div>
                    {form.paymentStatus === "PAID" && (
                        <label className="grid max-w-[260px] gap-1.5 text-xs font-medium">
                            Data do pagamento
                            <span className="flex h-10 items-center gap-2 rounded-md border border-[#cfc6d1] bg-white px-2.5">
                                <CalendarDays size={15} className="text-[#8d8690]" />
                                <input
                                    required
                                    type="date"
                                    value={form.paymentDate ?? ""}
                                    onChange={(event) =>
                                        onChange({ ...form, paymentDate: event.target.value })
                                    }
                                    className="min-w-0 flex-1 bg-transparent text-xs font-normal outline-none"
                                />
                            </span>
                        </label>
                    )}
                    {!editing && (
                        <ExpenseRecurrenceFields
                            recurrence={form.recurrence ?? null}
                            date={form.date}
                            error={error}
                            onChange={(recurrence) => onChange({ ...form, recurrence })}
                        />
                    )}
                    <section className="grid gap-1.5 text-xs font-medium">
                        <span>Comprovante</span>
                        <input
                            ref={proofInput}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                            className="sr-only"
                            aria-label={`Selecionar comprovante para ${expense?.description ?? form.description}`}
                            disabled={!editing || proofUploading}
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) onProofUpload(file);
                                event.target.value = "";
                            }}
                        />
                        <div className="flex min-h-[58px] items-center gap-3 rounded-md border border-[#cfc6d1] bg-white px-3 py-2">
                            <button
                                type="button"
                                aria-label="Anexar comprovante à despesa"
                                disabled={!editing || proofUploading}
                                onClick={() => proofInput.current?.click()}
                                className="grid size-8 shrink-0 place-items-center rounded text-[#aaa4ad] hover:bg-[#f3eff5] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Paperclip size={22} />
                            </button>
                            <div className="min-w-0 flex-1">
                                {!expense?.proofs?.length ? (
                                    <p className="text-center text-[11px] text-[#625c66]">
                                        {proofUploading
                                            ? "Enviando comprovante…"
                                            : editing
                                              ? "Sem documento anexado · clique no clipe para anexar"
                                              : "Salve a despesa para anexar um comprovante"}
                                    </p>
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {expense.proofs.map((proof, index) => (
                                            <a
                                                key={proof.id}
                                                href={proof.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="max-w-full truncate rounded bg-[#edf6e8] px-2 py-1 text-[10px] font-medium text-[#43752d]"
                                            >
                                                Comprovante {index + 1} · {proof.type}
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <p className="text-[10px] font-normal text-[#817b84]">
                            PDF, JPG, PNG ou WEBP · máximo 10 MB
                        </p>
                    </section>
                    <footer className="mt-1 flex flex-wrap justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-9 rounded-md border border-[#cfc6d1] px-4 text-xs font-medium hover:bg-[#f3eff5]"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#70c34c] px-5 text-xs font-semibold text-white hover:bg-[#5eac3c] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Check size={14} />{" "}
                            {saving ? "Salvando…" : editing ? "Salvar alterações" : "Criar despesa"}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}

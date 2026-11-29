"use client";

import { useRef } from "react";
import { Paperclip, Pencil } from "lucide-react";
import type { Expense } from "@/features/expenses/api/expenses.api";
import { formatCurrency, formatDate } from "@/features/expenses/lib/finance-format";

export function SharedExpenseRow({
    expense,
    canEdit,
    proofUploading,
    onEdit,
    onProofUpload,
}: {
    expense: Expense;
    canEdit: boolean;
    proofUploading: boolean;
    onEdit: () => void;
    onProofUpload: (file: File) => void;
}) {
    const proofInput = useRef<HTMLInputElement>(null);
    return (
        <div className="grid gap-2 border-t border-[#eee9f0] px-3 py-2 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="min-w-0">
                <p className="truncate font-medium text-[#333039]">{expense.description}</p>
                <p className="mt-0.5 text-[10px] text-[#817b84]">
                    Vence: {formatDate(expense.date)} · Pago:{" "}
                    {expense.paidAt ? formatDate(expense.paidAt) : "Pendente"}
                </p>
                {!!expense.proofs?.length && (
                    <div className="mt-1 flex flex-wrap gap-1">
                        {expense.proofs.map((proof, index) => (
                            <a
                                key={proof.id}
                                href={proof.url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded bg-[#edf6e8] px-1.5 py-0.5 text-[9px] font-medium text-[#43752d]"
                            >
                                Comprovante {index + 1} · {proof.type}
                            </a>
                        ))}
                    </div>
                )}
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
                <strong className="whitespace-nowrap">
                    {formatCurrency(expense.totalAmount ?? expense.amount)}
                </strong>
                {canEdit && (
                    <>
                        <input
                            ref={proofInput}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                            className="sr-only"
                            aria-label={`Selecionar comprovante para ${expense.description}`}
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) onProofUpload(file);
                                event.target.value = "";
                            }}
                        />
                        <button
                            type="button"
                            aria-label={`Anexar comprovante a ${expense.description}`}
                            title="Anexar comprovante"
                            disabled={proofUploading}
                            onClick={() => proofInput.current?.click()}
                            className="grid size-7 place-items-center rounded text-[#817b84] hover:bg-[#f1edf3] disabled:opacity-50"
                        >
                            <Paperclip size={14} />
                        </button>
                    </>
                )}
                {canEdit && (
                    <button
                        type="button"
                        onClick={onEdit}
                        className="inline-flex h-7 items-center gap-1 rounded border border-[#ded7e1] px-2 text-[10px] font-medium text-[#625c66] hover:bg-[#f8f6f9]"
                    >
                        <Pencil size={12} /> Editar
                    </button>
                )}
            </div>
        </div>
    );
}

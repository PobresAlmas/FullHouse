"use client";

import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, Wallet, X } from "lucide-react";
import type { Expense } from "@/features/expenses/api/expenses.api";
import {
    amountToCents,
    centsToAmount,
    formatCurrency,
    formatDate,
    sortExpenses,
} from "@/features/expenses/lib/finance-format";

function scopeLabel(expense: Expense) {
    return expense.scope === "PERSONAL" ? "Pessoal" : (expense.homeName ?? "Casa");
}

export function ExpenseSummaryDialog({
    type,
    expenses,
    onClose,
    onSelectExpense,
}: {
    type: "PENDING" | "PAID_THIS_MONTH" | "LAST_3_MONTHS";
    expenses: Expense[];
    onClose: () => void;
    onSelectExpense: (expense: Expense) => void;
}) {
    const [page, setPage] = useState(0);
    const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthExpenses = selectedMonth
        ? sortExpenses(expenses.filter((expense) => expense.date?.startsWith(selectedMonth)))
        : null;
    const rows =
        monthExpenses ??
        (type === "PENDING"
            ? sortExpenses(expenses.filter((expense) => expense.paymentStatus === "PENDING"))
            : type === "PAID_THIS_MONTH"
              ? sortExpenses(
                    expenses.filter(
                        (expense) =>
                            expense.paymentStatus === "PAID" &&
                            expense.paidAt?.startsWith(monthPrefix)
                    )
                )
              : Array.from({ length: 3 }, (_, index) => {
                    const month = new Date(now.getFullYear(), now.getMonth() - index, 1);
                    const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
                    const monthExpenses = expenses.filter((expense) =>
                        expense.date?.startsWith(prefix)
                    );
                    return {
                        id: prefix,
                        description: new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(
                            month
                        ),
                        amount: centsToAmount(
                            monthExpenses.reduce(
                                (sum, expense) => sum + amountToCents(expense.amount),
                                0
                            )
                        ),
                        date: null,
                        subgroup: null,
                        paymentStatus: "PAID" as const,
                        paidBy: null,
                        paidAt: null,
                        canEdit: false,
                    } satisfies Expense;
                }));
    const pageCount = Math.max(1, Math.ceil(rows.length / 3));
    const visibleRows = rows.slice(page * 3, page * 3 + 3);
    const title = selectedMonth
        ? new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
              new Date(`${selectedMonth}-01T00:00:00`)
          )
        : type === "PENDING"
          ? "Total a pagar"
          : type === "PAID_THIS_MONTH"
            ? "Total pago"
            : "Média Mensal";
    const subtitle = selectedMonth
        ? "Despesas deste mês"
        : type === "PENDING"
          ? "Todas as contas faltantes a pagar"
          : type === "PAID_THIS_MONTH"
            ? "Todas as contas pagas no último mês"
            : "Média de conta de cada Mês";

    return (
        <div
            className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-[#17131a]/70 p-4"
            onMouseDown={(event) => event.target === event.currentTarget && onClose()}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="expense-summary-title"
                className="my-auto w-full max-w-[370px] rounded-2xl bg-[#fff] px-4 py-3.5 shadow-2xl"
            >
                <header className="mb-3 flex items-start justify-between">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <span
                            className={`grid size-7 shrink-0 place-items-center rounded-lg ${type === "PENDING" ? "bg-red-100 text-red-600" : type === "PAID_THIS_MONTH" ? "bg-green-200 text-green-700" : "bg-[#eeeaf0] text-[#79737c]"}`}
                        >
                            {type === "PENDING" ? (
                                <Wallet size={17} />
                            ) : type === "PAID_THIS_MONTH" ? (
                                <Check size={18} />
                            ) : (
                                <span>↗</span>
                            )}
                        </span>
                        <div className="min-w-0">
                            <h2 id="expense-summary-title" className="truncate text-sm font-bold">
                                {title}
                            </h2>
                            <p className="truncate text-[10px] text-[#817b84]">{subtitle}</p>
                        </div>
                    </div>
                    {selectedMonth && (
                        <button
                            type="button"
                            aria-label="Voltar aos meses"
                            onClick={() => {
                                setSelectedMonth(null);
                                setPage(0);
                            }}
                            className="ml-2 grid size-6 shrink-0 cursor-pointer place-items-center rounded hover:bg-[#f1edf3]"
                        >
                            <ArrowLeft size={16} />
                        </button>
                    )}
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={onClose}
                        className="ml-2 grid size-6 shrink-0 cursor-pointer place-items-center rounded hover:bg-[#f1edf3]"
                    >
                        <X size={17} />
                    </button>
                </header>

                {visibleRows.length === 0 ? (
                    <p className="rounded-lg border border-[#dedade] px-3 py-5 text-center text-xs text-[#817b84]">
                        {type === "PENDING"
                            ? "Nenhuma conta pendente."
                            : "Nenhuma despesa encontrada neste período."}
                    </p>
                ) : (
                    <ul className="space-y-2.5">
                        {visibleRows.map((expense) => (
                            <li key={expense.id}>
                                <button
                                    type="button"
                                    disabled={
                                        type === "LAST_3_MONTHS"
                                            ? Boolean(selectedMonth && !expense.canEdit)
                                            : !expense.canEdit
                                    }
                                    onClick={() => {
                                        if (type === "LAST_3_MONTHS" && !selectedMonth) {
                                            setSelectedMonth(expense.id);
                                            setPage(0);
                                        } else {
                                            onSelectExpense(expense);
                                        }
                                    }}
                                    className="flex min-h-[48px] w-full cursor-pointer items-center gap-2 rounded-lg border border-[#dedade] px-2.5 py-1.5 text-left hover:bg-[#faf9fa] disabled:cursor-default disabled:hover:bg-white"
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[10px] font-semibold">
                                            {expense.description}
                                        </span>
                                        <span className="block truncate text-[8px] text-[#817b84]">
                                            ◷ Vencimento:{" "}
                                            {expense.date
                                                ? formatDate(expense.date)
                                                : "Sem vencimento"}
                                        </span>
                                    </span>
                                    <span className="max-w-[72px] truncate rounded-full border border-[#cfc9ce] bg-[#f4f1f3] px-2 py-1 text-[9px]">
                                        {expense.subgroup?.nome ?? (scopeLabel(expense) || "Casa")}
                                    </span>
                                    <span className="shrink-0 rounded-full border border-[#cfc9ce] bg-[#f4f1f3] px-2 py-1 text-[9px] font-semibold">
                                        {formatCurrency(expense.amount)}
                                    </span>
                                    <ChevronRight size={14} className="shrink-0 text-[#b6c3cf]" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                {pageCount > 1 && (
                    <nav
                        aria-label="Paginação das despesas"
                        className="mt-3 flex items-center justify-center gap-1.5"
                    >
                        {Array.from({ length: pageCount }, (_, index) => (
                            <button
                                key={index}
                                type="button"
                                onClick={() => setPage(index)}
                                aria-current={page === index ? "page" : undefined}
                                className={`grid size-5 cursor-pointer place-items-center rounded text-[9px] ${page === index ? "bg-[#b4c9a9] font-semibold text-[#38572c]" : "text-[#817b84] hover:bg-[#f1edf3]"}`}
                            >
                                {index + 1}
                            </button>
                        ))}
                    </nav>
                )}
            </section>
        </div>
    );
}

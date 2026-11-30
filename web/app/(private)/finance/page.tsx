"use client";
import { LoadingPlaceholder } from "@/components/ui/loading-placeholder";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { BarChart3, Check, Download, House, Plus, Wallet } from "lucide-react";
import {
    createExpenseSubgroup,
    createExpense,
    deleteExpense,
    getAllExpenseSubgroups,
    getExpenseSubgroups,
    getExpenseHomes,
    getExpenseHomeMembers,
    getExpenses,
    setExpensePaymentStatus,
    updateExpenseSubgroup,
    uploadExpenseProof,
    updateExpense,
} from "@/features/expenses/api/expenses.api";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppPageHeader } from "@/components/layout/AppPageHeader";
import { ResidenceScopeControl } from "@/components/layout/ResidenceScopeControl";
import { getResidencePreferences } from "@/features/settings/api/settings.api";
import { canCreateOrEditResidenceContent } from "@/features/residences/permissions";
import { getResidences } from "@/features/residences/api/residences.api";
import type {
    CreateExpenseInput,
    Expense,
    ExpenseSubgroup,
    ExpenseHome,
    ExpenseHomeMember,
    ExpenseScope,
    ExpenseReminder,
} from "@/features/expenses/api/expenses.api";
import type { Residence } from "@/features/residences/api/residences.api";
import { AuthContext } from "@/providers/AuthProvider";
import { expenseMonthRange } from "@/features/expenses/lib/finance-format";
import { ExpenseRecurrenceModal } from "@/features/expenses/components/ExpenseRecurrenceModal";
import { ExpenseModal } from "@/features/expenses/components/ExpenseFormModal";
import { ExpenseSummaryDialog } from "@/features/expenses/components/ExpenseSummaryDialog";
import { ExpenseReminderModal } from "@/features/expenses/components/ExpenseReminderModal";
import { SubgroupModal } from "@/features/expenses/components/SubgroupModal";
import { SubgroupListModal } from "@/features/expenses/components/SubgroupListModal";
import { SummaryCard } from "@/features/expenses/components/FinanceSummaryCard";
import { CalendarWidget } from "@/features/expenses/components/FinanceCalendarWidget";
import { ExpenseRow } from "@/features/expenses/components/FinanceExpenseRow";
import { DeleteExpenseDialog } from "@/features/expenses/components/FinanceDeleteExpenseDialog";

type FormState = CreateExpenseInput;
type ExpenseSummaryModal = "PENDING" | "PAID_THIS_MONTH" | "LAST_3_MONTHS";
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
type ModalState = { mode: "create" } | { mode: "edit"; expense: Expense } | null;
type ReminderDialogState = { expenseId: string | null; mode: "create" | "view" | "edit" } | null;

const initialForm: FormState = {
    description: "",
    amount: "",
    date: "",
    paymentDate: "",
    subgroupId: "",
    paymentStatus: "PENDING",
    recurrence: null,
};

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
function amountToCents(amount: string) {
    const normalized = amount.replace(",", ".");
    if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(normalized)) return 0;
    return Math.round(Number(normalized) * 100);
}

function isValidDate(value: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const [, year, month, day] = match;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    return (
        date.getFullYear() === Number(year) &&
        date.getMonth() === Number(month) - 1 &&
        date.getDate() === Number(day)
    );
}

function formatCurrency(amount: string | number) {
    return currency.format(Number(amount));
}

function getErrorMessage(error: unknown) {
    if (typeof error === "object" && error !== null && "response" in error) {
        const response = (error as { response?: { data?: { message?: unknown } } }).response;
        const message = response?.data?.message;
        if (typeof message === "string") return message;
        if (Array.isArray(message)) return message.join(" ");
    }
    if (typeof error === "object" && error !== null && "message" in error) {
        const message = (error as { message?: unknown }).message;
        if (typeof message === "string") return message;
    }
    return "Não foi possível concluir a operação. Tente novamente.";
}

function localIsoDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function sortExpenses(items: Expense[]) {
    return [...items].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
}

export default function FinancePage() {
    const auth = useContext(AuthContext);
    const greetingName = auth?.user?.name?.trim() || auth?.user?.email || "Morador";
    const [homes, setHomes] = useState<ExpenseHome[]>([]);
    const [residences, setResidences] = useState<Residence[]>([]);
    const [subgroups, setSubgroups] = useState<ExpenseSubgroup[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [showOverdue, setShowOverdue] = useState(true);
    const [scope, setScope] = useState<ExpenseScope>("HOME");
    const [summaryModal, setSummaryModal] = useState<ExpenseSummaryModal | null>(null);
    const [paymentUpdatingIds, setPaymentUpdatingIds] = useState<string[]>([]);
    const [proofUploadingIds, setProofUploadingIds] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [reportLoading, setReportLoading] = useState(false);
    const [modal, setModal] = useState<ModalState>(null);
    const [recurrenceExpense, setRecurrenceExpense] = useState<Expense | null>(null);
    const [subgroupModalOpen, setSubgroupModalOpen] = useState(false);
    const [subgroupName, setSubgroupName] = useState("");
    const [subgroupExpenseDrafts, setSubgroupExpenseDrafts] = useState<SubgroupExpenseDraft[]>([]);
    const [editingSubgroup, setEditingSubgroup] = useState<ExpenseSubgroup | null>(null);
    const [subgroupHomeId, setSubgroupHomeId] = useState("");
    const [homeMembers, setHomeMembers] = useState<ExpenseHomeMember[]>([]);
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
    const [membersLoading, setMembersLoading] = useState(false);
    const [subgroupSaving, setSubgroupSaving] = useState(false);
    const [subgroupError, setSubgroupError] = useState("");
    const [subgroupViewerOpen, setSubgroupViewerOpen] = useState(false);
    const [allSubgroups, setAllSubgroups] = useState<ExpenseSubgroup[]>([]);
    const [allSubgroupsLoading, setAllSubgroupsLoading] = useState(false);
    const [reminderDialog, setReminderDialog] = useState<ReminderDialogState>(null);
    const memberRequest = useRef(0);
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
    const [form, setForm] = useState<FormState>(initialForm);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [formError, setFormError] = useState("");
    const [error, setError] = useState("");
    const [residencePermissionUnavailable, setResidencePermissionUnavailable] = useState(false);
    const [notice, setNotice] = useState<{ message: string; insightsHref?: string } | null>(null);

    useEffect(() => {
        let active = true;
        Promise.allSettled([getExpenseHomes(), getResidences()])
            .then(async ([homesResult, residencesResult]) => {
                if (homesResult.status === "rejected") throw homesResult.reason;
                if (!active) return;

                const availableHomes = homesResult.value;
                const availableResidences =
                    residencesResult.status === "fulfilled" ? residencesResult.value : [];
                setHomes(availableHomes);
                setResidences(availableResidences);
                setResidencePermissionUnavailable(residencesResult.status === "rejected");
                if (scope === "HOME" && availableHomes.length === 0) {
                    setSubgroups([]);
                    setExpenses([]);
                    setError("");
                    return;
                }

                const [availableSubgroups, registeredExpenses, preferences] = await Promise.all([
                    getExpenseSubgroups(),
                    getExpenses(scope),
                    availableHomes[0] ? getResidencePreferences(availableHomes[0].id) : null,
                ]);
                if (!active) return;
                setSubgroups(availableSubgroups);
                setExpenses(sortExpenses(registeredExpenses));
                if (preferences) setShowOverdue(preferences.finance.showOverdue);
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
    }, [scope]);

    const visibleExpenses = useMemo(() => {
        const today = localIsoDate(new Date());
        return expenses.filter(
            (expense) =>
                scope !== "HOME" ||
                showOverdue ||
                expense.paymentStatus !== "PENDING" ||
                !expense.date ||
                expense.date >= today
        );
    }, [expenses, scope, showOverdue]);

    async function loadHomeMembers(homeId: string) {
        const requestId = ++memberRequest.current;
        setMembersLoading(true);
        setHomeMembers([]);
        try {
            const members = await getExpenseHomeMembers(homeId);
            if (memberRequest.current === requestId) setHomeMembers(members);
        } catch (loadError: unknown) {
            if (memberRequest.current === requestId) setSubgroupError(getErrorMessage(loadError));
        } finally {
            if (memberRequest.current === requestId) setMembersLoading(false);
        }
    }

    useEffect(() => {
        if (
            !modal &&
            !expenseToDelete &&
            !subgroupModalOpen &&
            !subgroupViewerOpen &&
            !reminderDialog &&
            !summaryModal
        )
            return;
        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setModal(null);
                setExpenseToDelete(null);
                setSubgroupModalOpen(false);
                setSubgroupViewerOpen(false);
                setReminderDialog(null);
                setSummaryModal(null);
            }
        }
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [
        modal,
        expenseToDelete,
        subgroupModalOpen,
        subgroupViewerOpen,
        reminderDialog,
        summaryModal,
    ]);

    const totals = useMemo(() => {
        const now = new Date();
        const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        const threeMonthStart = localIsoDate(new Date(now.getFullYear(), now.getMonth() - 2, 1));
        const outstanding = expenses
            .filter((expense) => expense.paymentStatus === "PENDING")
            .reduce((sum, expense) => sum + amountToCents(expense.amount), 0);
        const paidThisMonth = expenses
            .filter(
                (expense) =>
                    expense.paymentStatus === "PAID" && expense.paidAt?.startsWith(monthPrefix)
            )
            .reduce((sum, expense) => sum + amountToCents(expense.amount), 0);
        const paidThisMonthCount = expenses.filter(
            (expense) => expense.paymentStatus === "PAID" && expense.paidAt?.startsWith(monthPrefix)
        ).length;
        const total = expenses
            .filter((expense) => expense.date && expense.date >= threeMonthStart)
            .reduce((sum, expense) => sum + amountToCents(expense.amount), 0);

        return {
            outstanding,
            paidThisMonth,
            paidThisMonthCount,
            monthlyAverage: Math.round(total / 3),
        };
    }, [expenses]);

    async function downloadHouseReport() {
        const home = homes[0];
        if (!home || reportLoading) return;
        setReportLoading(true);
        try {
            const members = await getExpenseHomeMembers(home.id);
            const expenseCents = (expense: Expense) =>
                amountToCents(expense.totalAmount ?? expense.amount);
            const today = new Date();
            const previousMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const previousMonthPrefix = localIsoDate(previousMonthStart).slice(0, 7);
            const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
                month: "long",
                year: "numeric",
            });
            const monthLabels = [2, 1, 0].map((offset) => {
                const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
                return { key: localIsoDate(date).slice(0, 7), label: monthFormatter.format(date) };
            });
            const paidLastMonth = new Map<string, number>();
            expenses.forEach((expense) => {
                if (
                    expense.paymentStatus !== "PAID" ||
                    !expense.paidAt?.startsWith(previousMonthPrefix) ||
                    !expense.paidBy
                )
                    return;
                paidLastMonth.set(
                    expense.paidBy,
                    (paidLastMonth.get(expense.paidBy) ?? 0) + expenseCents(expense)
                );
            });
            const paidRank = [...paidLastMonth.entries()].sort((a, b) => b[1] - a[1]);
            const balances = new Map<string, number>();
            const addBalance = (debtor: string, creditor: string, cents: number) => {
                if (!cents || debtor === creditor) return;
                const key = `${debtor}\u0000${creditor}`;
                balances.set(key, (balances.get(key) ?? 0) + cents);
            };
            for (const expense of expenses) {
                if (expense.paymentStatus !== "PAID" || !expense.paidBy) continue;
                let shares = expense.allocations?.map((allocation) => ({
                    name: allocation.memberName,
                    cents: amountToCents(allocation.amount),
                }));
                if (!shares?.length && expense.allocationStrategy !== "PERSONALIZADO") {
                    const subgroup = subgroups.find((item) => item.id === expense.subgroup?.id);
                    const participants = subgroup?.memberDetails?.length
                        ? subgroup.memberDetails
                        : subgroup?.members.length
                          ? subgroup.members.map((name) => ({
                                id: members.find((member) => member.name === name)?.id ?? name,
                                name,
                            }))
                          : members;
                    const totalCents = expenseCents(expense);
                    const base = participants.length
                        ? Math.floor(totalCents / participants.length)
                        : 0;
                    let remainder = participants.length ? totalCents % participants.length : 0;
                    shares = participants.map((member) => ({
                        name: member.name,
                        cents: base + (remainder-- > 0 ? 1 : 0),
                    }));
                }
                shares?.forEach((share) => addBalance(share.name, expense.paidBy!, share.cents));
            }
            const processedPairs = new Set<string>();
            const debtRows = [...balances.entries()]
                .flatMap(([key, cents]) => {
                    const [debtor, creditor] = key.split("\u0000");
                    const pairKey = [debtor, creditor]
                        .sort((a, b) => a.localeCompare(b))
                        .join("\u0000");
                    if (processedPairs.has(pairKey)) return [];
                    processedPairs.add(pairKey);
                    const reverse = balances.get(`${creditor}\u0000${debtor}`) ?? 0;
                    if (cents === reverse) return [];
                    return cents > reverse
                        ? [{ debtor, creditor, cents: cents - reverse }]
                        : [{ debtor: creditor, creditor: debtor, cents: reverse - cents }];
                })
                .sort((a, b) => b.cents - a.cents);
            const history = monthLabels.map(({ key, label }) => {
                const inMonth = expenses.filter(
                    (expense) =>
                        expense.date?.startsWith(key) && expense.paymentStatus !== "CANCELLED"
                );
                return {
                    label,
                    paid: inMonth
                        .filter((expense) => expense.paymentStatus === "PAID")
                        .reduce((sum, expense) => sum + expenseCents(expense), 0),
                    pending: inMonth
                        .filter((expense) => expense.paymentStatus === "PENDING")
                        .reduce((sum, expense) => sum + expenseCents(expense), 0),
                };
            });

            const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const left = 44;
            const right = pageWidth - 44;
            const green = [78, 129, 47] as const;
            const purple = [110, 75, 145] as const;
            const gray = [112, 106, 116] as const;
            const money = (cents: number) => currency.format(cents / 100);
            const addHeader = (page: number) => {
                pdf.setFillColor(78, 129, 47);
                pdf.roundedRect(left, 34, 28, 28, 6, 6, "F");
                pdf.setTextColor(255, 255, 255);
                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(15);
                pdf.text("F", left + 9, 53);
                pdf.setTextColor(41, 37, 45);
                pdf.setFontSize(15);
                pdf.text("FullHouse", left + 36, 53);
                pdf.setFont("helvetica", "normal");
                pdf.setFontSize(9);
                pdf.setTextColor(...gray);
                pdf.text(home.name, right, 52, { align: "right" });
                pdf.setDrawColor(222, 214, 226);
                pdf.line(left, 72, right, 72);
                pdf.setFontSize(8);
                pdf.text(`Relatório financeiro · ${page}`, right, pageHeight - 22, {
                    align: "right",
                });
            };
            const sectionTitle = (title: string, x: number, y: number) => {
                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(13);
                pdf.setTextColor(41, 37, 45);
                pdf.text(title, x, y);
            };

            addHeader(1);
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(22);
            pdf.setTextColor(41, 37, 45);
            pdf.text("Resumo financeiro da casa", left, 108);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.setTextColor(...gray);
            pdf.text(`Pagamentos de ${monthFormatter.format(previousMonthStart)}`, left, 127);

            const kpis = [
                {
                    label: "Pago no mês passado",
                    value: money(paidRank.reduce((sum, row) => sum + row[1], 0)),
                },
                {
                    label: "Pendente na casa",
                    value: money(
                        expenses
                            .filter((expense) => expense.paymentStatus === "PENDING")
                            .reduce((sum, expense) => sum + expenseCents(expense), 0)
                    ),
                },
                {
                    label: "Média mensal · 3 meses",
                    value: money(
                        Math.round(
                            history.reduce((sum, month) => sum + month.paid + month.pending, 0) / 3
                        )
                    ),
                },
            ];
            const cardGap = 10;
            const cardWidth = (right - left - cardGap * 2) / 3;
            kpis.forEach((item, index) => {
                const x = left + index * (cardWidth + cardGap);
                pdf.setFillColor(248, 246, 249);
                pdf.setDrawColor(222, 214, 226);
                pdf.roundedRect(x, 145, cardWidth, 58, 8, 8, "FD");
                pdf.setFont("helvetica", "normal");
                pdf.setFontSize(8);
                pdf.setTextColor(...gray);
                pdf.text(item.label, x + 10, 162);
                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(13);
                pdf.setTextColor(...green);
                pdf.text(item.value, x + 10, 188);
            });

            sectionTitle(
                `Quem pagou mais · ${monthFormatter.format(previousMonthStart)}`,
                left,
                234
            );
            const rankRows = paidRank.length ? paidRank.slice(0, 8) : [];
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);
            pdf.setTextColor(41, 37, 45);
            if (!rankRows.length) {
                pdf.setTextColor(...gray);
                pdf.text("Nenhum pagamento registrado no mês passado.", left, 255);
            } else {
                rankRows.forEach(([name, cents], index) => {
                    const y = 256 + index * 22;
                    pdf.setTextColor(...gray);
                    pdf.text(`${index + 1}.`, left, y);
                    pdf.setTextColor(41, 37, 45);
                    pdf.text(name, left + 22, y);
                    pdf.setFont("helvetica", "bold");
                    pdf.text(money(cents), right, y, { align: "right" });
                    pdf.setFont("helvetica", "normal");
                    pdf.setDrawColor(238, 233, 240);
                    pdf.line(left + 22, y + 7, right, y + 7);
                });
            }

            const debtY = 256 + Math.max(rankRows.length, 1) * 22 + 15;
            sectionTitle("Saldos entre moradores", left, debtY);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(8);
            pdf.setTextColor(...gray);
            pdf.text(
                "Rateios de despesas quitadas, comparados com quem adiantou o pagamento.",
                left,
                debtY + 15
            );
            const visibleDebts = debtRows.slice(0, 14);
            if (!visibleDebts.length) {
                pdf.text(
                    "Não há valores a acertar entre moradores com os dados disponíveis.",
                    left,
                    debtY + 34
                );
            } else {
                visibleDebts.forEach((debt, index) => {
                    const y = debtY + 36 + index * 19;
                    pdf.setTextColor(41, 37, 45);
                    pdf.text(`${debt.debtor} deve a ${debt.creditor}`, left, y);
                    pdf.setFont("helvetica", "bold");
                    pdf.text(money(debt.cents), right, y, { align: "right" });
                    pdf.setFont("helvetica", "normal");
                });
                if (debtRows.length > visibleDebts.length) {
                    pdf.setFontSize(7.5);
                    pdf.setTextColor(...gray);
                    pdf.text(
                        `Mais ${debtRows.length - visibleDebts.length} saldo(s) não exibido(s).`,
                        left,
                        debtY + 36 + visibleDebts.length * 19
                    );
                }
            }
            pdf.setFontSize(7.5);
            pdf.setTextColor(...gray);
            pdf.text(
                "Saldos usam rateios cadastrados (ou divisão igualitária quando aplicável). Despesas pendentes sem pagador definido não representam dívida entre moradores.",
                left,
                pageHeight - 42,
                { maxWidth: right - left }
            );

            pdf.addPage();
            addHeader(2);
            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(20);
            pdf.setTextColor(41, 37, 45);
            pdf.text("Histórico financeiro", left, 110);
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.setTextColor(...gray);
            pdf.text("Últimos 3 meses · valores agrupados pelo mês de vencimento", left, 130);

            sectionTitle("Pagamentos e pendências", left, 174);
            const chartX = left + 35;
            const chartY = 375;
            const chartW = right - left - 55;
            const chartH = 170;
            const maxValue = Math.max(
                1,
                ...history.flatMap((month) => [month.paid, month.pending])
            );
            pdf.setDrawColor(210, 204, 214);
            pdf.line(chartX, chartY - chartH, chartX, chartY);
            pdf.line(chartX, chartY, chartX + chartW, chartY);
            const barGroup = chartW / history.length;
            const barWidth = 24;
            history.forEach((month, index) => {
                const center = chartX + barGroup * (index + 0.5);
                const paidH = (month.paid / maxValue) * chartH;
                const pendingH = (month.pending / maxValue) * chartH;
                pdf.setFillColor(...green);
                pdf.roundedRect(
                    center - barWidth - 2,
                    chartY - paidH,
                    barWidth,
                    Math.max(paidH, 1),
                    3,
                    3,
                    "F"
                );
                pdf.setFillColor(207, 197, 216);
                pdf.roundedRect(
                    center + 2,
                    chartY - pendingH,
                    barWidth,
                    Math.max(pendingH, 1),
                    3,
                    3,
                    "F"
                );
                pdf.setFontSize(8);
                pdf.setTextColor(...gray);
                pdf.text(month.label, center, chartY + 17, { align: "center" });
                pdf.setFontSize(7);
                pdf.text(money(month.paid), center - 12, chartY - paidH - 6, { align: "right" });
                pdf.text(money(month.pending), center + 12, chartY - pendingH - 6);
            });
            pdf.setFillColor(...green);
            pdf.roundedRect(left, 407, 9, 9, 2, 2, "F");
            pdf.setFontSize(8);
            pdf.setTextColor(41, 37, 45);
            pdf.text("Pago", left + 14, 415);
            pdf.setFillColor(207, 197, 216);
            pdf.roundedRect(left + 58, 407, 9, 9, 2, 2, "F");
            pdf.text("Em aberto", left + 72, 415);

            sectionTitle("Evolução do total mensal", left, 465);
            const lineX = left + 30;
            const lineY = 672;
            const lineW = right - left - 60;
            const lineH = 150;
            const totalsByMonth = history.map((month) => month.paid + month.pending);
            const lineMax = Math.max(1, ...totalsByMonth);
            const points = totalsByMonth.map((value, index) => ({
                x: lineX + (lineW * index) / Math.max(1, totalsByMonth.length - 1),
                y: lineY - (value / lineMax) * lineH,
            }));
            pdf.setDrawColor(210, 204, 214);
            pdf.line(lineX, lineY - lineH, lineX, lineY);
            pdf.line(lineX, lineY, lineX + lineW, lineY);
            pdf.setDrawColor(...purple);
            pdf.setLineWidth(2.5);
            points.forEach((point, index) => {
                if (index > 0) pdf.line(points[index - 1].x, points[index - 1].y, point.x, point.y);
                pdf.setFillColor(...purple);
                pdf.circle(point.x, point.y, 4, "F");
                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(8);
                pdf.setTextColor(...purple);
                pdf.text(money(totalsByMonth[index]), point.x, point.y - 10, { align: "center" });
                pdf.setFont("helvetica", "normal");
                pdf.setTextColor(...gray);
                pdf.text(history[index].label, point.x, lineY + 17, { align: "center" });
            });
            pdf.save(
                `fullhouse-relatorio-${home.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${localIsoDate(today)}.pdf`
            );
        } catch (reportError) {
            setError(getErrorMessage(reportError));
        } finally {
            setReportLoading(false);
        }
    }

    const houseName = homes[0]?.name ?? null;
    const canEditHomeContent = (homeId?: string) => {
        const residence = residences.find((item) => item.id === homeId);
        return canCreateOrEditResidenceContent(
            residence?.membership?.role,
            residence?.creationEditPolicy,
            residence?.membership?.canEditContent
        );
    };
    const editableHomes = homes.filter((home) => canEditHomeContent(home.id));
    const canEditHouseContent = canEditHomeContent(homes[0]?.id);
    const canEditAnyHouseContent = editableHomes.length > 0;
    const canEditCurrentScope = scope === "PERSONAL" || canEditAnyHouseContent;
    const canEditExpenseContent = (expense: Expense) =>
        expense.homeId ? canEditHomeContent(expense.homeId) : expense.scope === "PERSONAL";

    function switchScope(nextScope: ExpenseScope) {
        if (nextScope === scope) return;
        setLoading(true);
        setExpenses([]);
        setSummaryModal(null);
        setScope(nextScope);
        setError("");
        setNotice(null);
    }

    function openCreateModal() {
        const defaultHome = editableHomes[0];
        if (scope === "HOME" && !defaultHome) return;
        setForm({
            ...initialForm,
            homeId: scope === "HOME" ? defaultHome.id : undefined,
            scope,
        });
        setFormError("");
        setNotice(null);
        setModal({ mode: "create" });
    }

    function openSubgroupModal() {
        const defaultHome = editableHomes[0];
        if (!defaultHome) return;
        setEditingSubgroup(null);
        setSubgroupExpenseDrafts([]);
        setSubgroupName("");
        setSubgroupHomeId(defaultHome.id);
        setHomeMembers([]);
        setSelectedMemberIds([]);
        setSubgroupError("");
        setSubgroupModalOpen(true);
        void loadHomeMembers(defaultHome.id);
    }

    function openEditSubgroup(group: ExpenseSubgroup) {
        if (!canEditHomeContent(group.homeId) || !group.canEdit) return;
        setSubgroupViewerOpen(false);
        setEditingSubgroup(group);
        setSubgroupExpenseDrafts([]);
        setSubgroupName(group.name);
        setSubgroupHomeId(group.homeId);
        setHomeMembers([]);
        setSelectedMemberIds(
            group.memberIds ?? group.memberDetails?.map((member) => member.id) ?? []
        );
        setSubgroupError("");
        setSubgroupModalOpen(true);
        void loadHomeMembers(group.homeId);
    }

    async function openAllSubgroups() {
        setSubgroupViewerOpen(true);
        setAllSubgroupsLoading(true);
        try {
            setAllSubgroups(await getAllExpenseSubgroups());
        } catch (loadError: unknown) {
            setError(getErrorMessage(loadError));
        } finally {
            setAllSubgroupsLoading(false);
        }
    }

    function openReminder(expense?: Expense) {
        if (expense && !canEditExpenseContent(expense) && !expense.reminder) return;
        if (!expense && !expenses.some(canEditExpenseContent)) return;
        setReminderDialog({
            expenseId: expense?.id ?? null,
            mode: expense?.reminder ? "view" : "create",
        });
    }

    function saveReminderToList(expenseId: string, reminder: ExpenseReminder | null) {
        setExpenses((items) =>
            items.map((item) =>
                item.id === expenseId
                    ? {
                          ...item,
                          reminder: reminder
                              ? {
                                    id: reminder.id,
                                    message: reminder.message,
                                    remindAt: reminder.remindAt,
                                }
                              : null,
                      }
                    : item
            )
        );
    }

    async function handleProofUpload(expense: Expense, file: File) {
        if (!canEditExpenseContent(expense)) return;
        if (file.size > 10 * 1024 * 1024) {
            setError("O comprovante deve ter no máximo 10 MB.");
            return;
        }
        if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) {
            setError("Envie um arquivo PDF, JPG, PNG ou WEBP.");
            return;
        }
        setProofUploadingIds((ids) => [...ids, expense.id]);
        setError("");
        try {
            const proof = await uploadExpenseProof(expense.id, file);
            setExpenses((items) =>
                items.map((item) =>
                    item.id === expense.id
                        ? { ...item, proofs: [...(item.proofs ?? []), proof] }
                        : item
                )
            );
            setModal((current) =>
                current?.mode === "edit" && current.expense.id === expense.id
                    ? {
                          ...current,
                          expense: {
                              ...current.expense,
                              proofs: [...(current.expense.proofs ?? []), proof],
                          },
                      }
                    : current
            );
            setNotice({ message: "Comprovante anexado à despesa." });
        } catch (uploadError: unknown) {
            setError(getErrorMessage(uploadError));
        } finally {
            setProofUploadingIds((ids) => ids.filter((id) => id !== expense.id));
        }
    }

    async function handleCreateSubgroup(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSubgroupError("");
        if (!canEditHomeContent(subgroupHomeId)) {
            setSubgroupError("Você não tem permissão para editar o conteúdo desta casa.");
            return;
        }
        if (!subgroupName.trim()) {
            setSubgroupError("Informe o nome do subgrupo.");
            return;
        }
        if (selectedMemberIds.length === 0) {
            setSubgroupError("Selecione pelo menos um morador.");
            return;
        }
        setSubgroupSaving(true);
        try {
            const input = {
                homeId: subgroupHomeId,
                name: subgroupName.trim(),
                memberIds: selectedMemberIds,
            };
            const saved = editingSubgroup
                ? await updateExpenseSubgroup(editingSubgroup.id, input)
                : await createExpenseSubgroup(input);
            setSubgroups((items) => {
                const next = editingSubgroup
                    ? items.map((item) => (item.id === saved.id ? saved : item))
                    : [...items, saved];
                return next.sort((a, b) => a.name.localeCompare(b.name));
            });
            setAllSubgroups((items) => {
                const next = editingSubgroup
                    ? items.map((item) => (item.id === saved.id ? saved : item))
                    : [...items, saved];
                return next.sort((a, b) => a.name.localeCompare(b.name));
            });
            const createdExpenses: Expense[] = [];
            const failedDrafts: SubgroupExpenseDraft[] = [];
            for (const draft of subgroupExpenseDrafts) {
                try {
                    const created = await createExpense({
                        ...draft,
                        homeId: saved.homeId,
                        subgroupId: saved.id,
                        scope: "HOME",
                    });
                    createdExpenses.push(created);
                } catch {
                    failedDrafts.push(draft);
                }
            }
            if (createdExpenses.length) {
                setExpenses((items) => sortExpenses([...items, ...createdExpenses]));
            }
            setSubgroupExpenseDrafts(failedDrafts);
            if (failedDrafts.length) {
                setEditingSubgroup(saved);
                setSubgroupError(
                    `O subgrupo foi salvo, mas ${failedDrafts.length} ${failedDrafts.length === 1 ? "despesa não foi salva" : "despesas não foram salvas"}. Revise os dados e tente novamente.`
                );
                return;
            }
            setSubgroupModalOpen(false);
            setNotice({
                message: editingSubgroup
                    ? `Subgrupo “${saved.name}” atualizado com sucesso.`
                    : `Subgrupo “${saved.name}” criado com sucesso.`,
            });
            setEditingSubgroup(null);
        } catch (createError: unknown) {
            setSubgroupError(getErrorMessage(createError));
        } finally {
            setSubgroupSaving(false);
        }
    }

    function openEditModal(expense: Expense) {
        if (!expense.canEdit || !canEditExpenseContent(expense)) return;
        setForm({
            description: expense.description,
            amount: expense.amount,
            date: expense.date?.slice(0, 10) ?? "",
            paymentDate: expense.paidAt?.slice(0, 10) ?? "",
            homeId: expense.homeId ?? homes[0]?.id,
            subgroupId: expense.subgroup?.id ?? "",
            paymentStatus: expense.paymentStatus === "PAID" ? "PAID" : "PENDING",
            recurrence: null,
            scope,
            allocations:
                expense.allocationStrategy === "PERSONALIZADO"
                    ? expense.allocations?.map(({ participationId, amount }) => ({
                          participationId,
                          amount,
                      }))
                    : undefined,
        });
        setFormError("");
        setNotice(null);
        setModal({ mode: "edit", expense });
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError("");

        const selectedSubgroup = subgroups.find((item) => item.id === form.subgroupId);
        const targetHomeId =
            scope === "HOME"
                ? (selectedSubgroup?.homeId ?? form.homeId ?? homes[0]?.id)
                : undefined;

        if (scope === "HOME" && !canEditHomeContent(targetHomeId)) {
            setFormError("Você não tem permissão para editar as despesas desta casa.");
            return;
        }
        if (scope === "HOME" && homes.length === 0) {
            setFormError("Associe-se a uma residência antes de cadastrar uma despesa.");
            return;
        }
        if (!form.description.trim() || !form.amount || !form.date) {
            setFormError("Preencha todos os campos obrigatórios.");
            return;
        }
        if (amountToCents(form.amount) <= 0) {
            setFormError("Informe um valor válido maior que zero, com até duas casas decimais.");
            return;
        }
        if (!isValidDate(form.date)) {
            setFormError("Informe uma data válida.");
            return;
        }
        if (
            form.recurrence?.endDate &&
            (!isValidDate(form.recurrence.endDate) || form.recurrence.endDate < form.date)
        ) {
            setFormError("A data final deve ser igual ou posterior ao primeiro vencimento.");
            return;
        }

        setSaving(true);
        try {
            const data = {
                ...form,
                description: form.description.trim(),
                amount: form.amount.replace(",", "."),
                homeId: targetHomeId,
                subgroupId: form.subgroupId || null,
                paymentDate: form.paymentStatus === "PAID" ? form.paymentDate || null : null,
                scope,
                ...(modal?.mode === "edit"
                    ? {}
                    : {
                          recurrence: form.recurrence
                              ? {
                                    frequency: form.recurrence.frequency,
                                    endDate: form.recurrence.endDate || null,
                                }
                              : null,
                      }),
            };
            const editing = modal?.mode === "edit";
            const saved = editing
                ? await updateExpense(modal.expense.id, data)
                : await createExpense(data);
            setExpenses((items) =>
                sortExpenses(
                    editing
                        ? items.map((item) => (item.id === saved.id ? saved : item))
                        : [saved, ...items]
                )
            );
            const homeId = saved.homeId ?? targetHomeId;
            const insightsParams =
                scope === "HOME" && homeId && saved.date
                    ? new URLSearchParams({
                          range: "CUSTOM",
                          ...expenseMonthRange(saved.date),
                          homeId,
                      })
                    : null;
            setNotice({
                message: editing
                    ? "Despesa atualizada com sucesso."
                    : "Despesa cadastrada com sucesso.",
                insightsHref: insightsParams ? `/finance/insights?${insightsParams}` : undefined,
            });
            setModal(null);
        } catch (saveError: unknown) {
            setFormError(getErrorMessage(saveError));
        } finally {
            setSaving(false);
        }
    }

    async function togglePersonalPayment(expense: Expense) {
        if (paymentUpdatingIds.includes(expense.id)) return;
        setPaymentUpdatingIds((ids) => [...ids, expense.id]);
        try {
            const result = await setExpensePaymentStatus(
                expense.id,
                expense.paymentStatus !== "PAID"
            );
            setExpenses((items) =>
                items.map((item) =>
                    item.id === expense.id
                        ? { ...item, paymentStatus: result.paymentStatus, paidAt: result.paidAt }
                        : item
                )
            );
        } catch (paymentError: unknown) {
            setError(getErrorMessage(paymentError));
        } finally {
            setPaymentUpdatingIds((ids) => ids.filter((id) => id !== expense.id));
        }
    }

    async function confirmDelete() {
        if (!expenseToDelete) return;
        if (!canEditExpenseContent(expenseToDelete)) return;
        setDeleting(true);
        setError("");
        try {
            await deleteExpense(expenseToDelete.id);
            setExpenses((items) => items.filter((item) => item.id !== expenseToDelete.id));
            setNotice({ message: "Despesa excluída com sucesso." });
            setExpenseToDelete(null);
            setModal(null);
        } catch (deleteError: unknown) {
            setError(getErrorMessage(deleteError));
        } finally {
            setDeleting(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#f8f4fa] text-[#29252d] md:flex">
            <AppSidebar activeSection="finance" residenceName={houseName} />

            <div className="min-w-0 flex-1">
                <AppPageHeader
                    greetingName={greetingName}
                    residenceName={houseName ?? (loading ? undefined : "Nenhuma casa ativa")}
                    residencePending={loading && !houseName}
                    residenceControl={
                        <ResidenceScopeControl
                            label="Contexto financeiro"
                            personal={scope === "PERSONAL"}
                            houseName={houseName ?? undefined}
                            houseDisabled={homes.length === 0}
                            onPersonal={() => switchScope("PERSONAL")}
                            onHouse={() => switchScope("HOME")}
                        />
                    }
                />

                <main className="mx-auto max-w-[1500px] p-5 md:p-[30px]">
                    {error && (
                        <div
                            role="alert"
                            className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                        >
                            {error}
                        </div>
                    )}
                    {residencePermissionUnavailable && (
                        <div
                            role="alert"
                            className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
                        >
                            Não foi possível verificar as permissões da residência. Os dados
                            continuam disponíveis para consulta, mas as alterações ficam
                            temporariamente desabilitadas.
                        </div>
                    )}
                    {notice && (
                        <div
                            role="status"
                            className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
                        >
                            {notice.message}
                            {notice.insightsHref && (
                                <Link
                                    href={notice.insightsHref}
                                    className="ml-2 font-semibold underline underline-offset-2"
                                >
                                    Ver mês da despesa nos Insights
                                </Link>
                            )}
                        </div>
                    )}

                    {!loading && scope === "HOME" && homes.length === 0 && (
                        <section className="rounded-xl border border-[#d6cdd9] bg-[#fffaff] p-10 text-center">
                            <House className="mx-auto mb-3 text-[#4f7f63]" size={30} />
                            <h2 className="font-semibold">Nenhuma residência associada</h2>
                            <p className="mt-1 text-sm text-[#77717c]">
                                Associe-se a uma residência para consultar e cadastrar despesas da
                                casa.
                            </p>
                        </section>
                    )}
                    <div
                        style={{
                            display:
                                !loading && scope === "HOME" && homes.length === 0
                                    ? "none"
                                    : undefined,
                        }}
                        className="mb-5 grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(250px,286px)]"
                    >
                        <section className="rounded-xl border border-[#d6cdd9] bg-[#fffaff] px-5 pb-5 pt-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#817b84] pb-1">
                                <h2 className="text-[22px] font-bold">
                                    {scope === "PERSONAL"
                                        ? "Dashboard Individual"
                                        : "Dashboard Casa"}
                                </h2>
                                {scope === "HOME" && !loading && (
                                    <Link
                                        href={notice?.insightsHref ?? "/finance/insights"}
                                        className="inline-flex items-center gap-2 rounded-lg border border-[#4e812f] px-3 py-2 text-sm font-medium text-[#3e6b25] hover:bg-[#f0f7ec]"
                                    >
                                        <BarChart3 size={16} /> Insights
                                    </Link>
                                )}
                            </div>
                            {loading ? (
                                <LoadingPlaceholder
                                    label="Carregando residências e despesas…"
                                    className="min-h-28"
                                />
                            ) : (
                                <div className="grid gap-3 md:grid-cols-3">
                                    <SummaryCard
                                        icon={<Wallet size={21} />}
                                        iconClass="bg-red-100 text-red-600"
                                        label={
                                            scope === "PERSONAL"
                                                ? "Total a pagar (Individual)"
                                                : "Total a pagar (Casa)"
                                        }
                                        value={formatCurrency(totals.outstanding / 100)}
                                        valueClass="text-red-700"
                                        detail={
                                            expenses.find(
                                                (expense) => expense.paymentStatus === "PENDING"
                                            )?.description ?? "Nenhuma despesa pendente"
                                        }
                                        detailIcon={<span className="text-red-600">▲</span>}
                                        onClick={() => setSummaryModal("PENDING")}
                                    />
                                    <SummaryCard
                                        icon={<Check size={22} />}
                                        iconClass="bg-green-200 text-green-700"
                                        label="Total pago este mês"
                                        value={formatCurrency(totals.paidThisMonth / 100)}
                                        valueClass="text-green-700"
                                        detail={`${totals.paidThisMonthCount} despesas pagas`}
                                        onClick={() => setSummaryModal("PAID_THIS_MONTH")}
                                    />
                                    <SummaryCard
                                        icon={<span className="text-lg">↗</span>}
                                        iconClass="bg-[#eeeaf0] text-[#79737c]"
                                        label="Média mensal"
                                        value={formatCurrency(totals.monthlyAverage / 100)}
                                        valueClass="text-[#211e24]"
                                        detail="Últimos 3 meses"
                                        onClick={() => setSummaryModal("LAST_3_MONTHS")}
                                    />
                                </div>
                            )}
                            {scope === "HOME" && !loading && homes.length > 0 && (
                                <div className="mt-5 flex justify-end border-t border-[#ded6e2] pt-4">
                                    <button
                                        type="button"
                                        onClick={() => void downloadHouseReport()}
                                        disabled={reportLoading}
                                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#4e812f] bg-[#4e812f] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#416d28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4e812f] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-65"
                                    >
                                        <Download size={16} aria-hidden="true" />
                                        {reportLoading
                                            ? "Preparando relatório…"
                                            : "Baixar relatório da casa"}
                                    </button>
                                </div>
                            )}
                        </section>

                        {!loading && <CalendarWidget expenses={expenses} />}
                    </div>

                    {scope === "PERSONAL" && (
                        <section className="mb-5 rounded-xl border border-[#d6cdd9] bg-[#fffaff] p-4">
                            <h2 className="font-semibold">Modo pessoal</h2>
                            <p className="mt-1 text-sm text-[#716b74]">
                                Aqui aparecem suas despesas pessoais e a sua parte nas despesas
                                compartilhadas. Essas informações são privadas.
                            </p>
                        </section>
                    )}
                    {!loading && scope === "HOME" && homes.length > 0 && !canEditHouseContent && (
                        <p className="mb-5 rounded-lg border border-[#ded6e2] bg-white p-3 text-sm text-[#716b74]">
                            Você pode consultar as despesas da casa, mas não tem permissão para
                            alterá-las.
                        </p>
                    )}

                    <section
                        style={{
                            display:
                                loading || (scope === "HOME" && homes.length === 0)
                                    ? "none"
                                    : undefined,
                        }}
                        className="overflow-hidden rounded-lg border border-[#e9e2eb] bg-[#fffaff]"
                    >
                        {expenses.length === 0 ? (
                            <div className="px-6 py-12 text-center">
                                <Wallet className="mx-auto mb-3 text-[#8b858e]" size={32} />
                                <h2 className="font-semibold">Nenhuma despesa cadastrada</h2>
                                <p className="mt-1 text-sm text-[#77717c]">
                                    {scope === "PERSONAL"
                                        ? "Adicione uma despesa para acompanhar seus gastos pessoais."
                                        : "Adicione uma despesa para acompanhar os gastos da casa."}
                                </p>
                                <button
                                    onClick={openCreateModal}
                                    disabled={loading || !canEditCurrentScope}
                                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#4e812f] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3e6b25]"
                                >
                                    <Plus size={17} /> Adicionar despesa
                                </button>
                            </div>
                        ) : (
                            <div className="min-w-0">
                                <table
                                    role="table"
                                    className="block w-full table-fixed text-left text-xs 2xl:table"
                                >
                                    <thead
                                        role="rowgroup"
                                        className="sr-only border-b border-[#eae4ec] text-[11px] font-semibold text-[#88849a] 2xl:not-sr-only"
                                    >
                                        <tr>
                                            {scope === "PERSONAL" && (
                                                <th scope="col" className="w-10 px-3 py-3">
                                                    <span className="sr-only">
                                                        Marcar como paga
                                                    </span>
                                                </th>
                                            )}
                                            <th scope="col" className="px-3 py-3">
                                                Descrição
                                            </th>
                                            <th scope="col" className="px-3 py-3">
                                                Categoria
                                            </th>
                                            <th scope="col" className="px-3 py-3">
                                                Pago por
                                            </th>
                                            <th scope="col" className="px-3 py-3">
                                                Data
                                            </th>
                                            <th scope="col" className="px-3 py-3">
                                                Valor
                                            </th>
                                            <th scope="col" className="px-3 py-3">
                                                Vencimento
                                            </th>
                                            <th scope="col" className="px-3 py-3">
                                                Status
                                            </th>
                                            <th scope="col" className="px-3 py-3 text-center">
                                                Comprovante
                                            </th>
                                            <th scope="col" className="px-3 py-3 text-center">
                                                Lembrete
                                            </th>
                                            <th scope="col" className="px-3 py-3 text-center">
                                                Ações
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody
                                        role="rowgroup"
                                        className="block divide-y divide-[#eee9f0] 2xl:table-row-group"
                                    >
                                        {visibleExpenses.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={scope === "PERSONAL" ? 11 : 10}
                                                    className="px-4 py-10 text-center text-sm text-[#77717c]"
                                                >
                                                    Nenhuma despesa corresponde às preferências de
                                                    exibição.
                                                </td>
                                            </tr>
                                        ) : (
                                            visibleExpenses.map((expense) => (
                                                <ExpenseRow
                                                    key={expense.id}
                                                    expense={
                                                        !canEditExpenseContent(expense)
                                                            ? { ...expense, canEdit: false }
                                                            : expense
                                                    }
                                                    onEdit={openEditModal}
                                                    onDelete={setExpenseToDelete}
                                                    onManageRecurrence={setRecurrenceExpense}
                                                    personalMode={scope === "PERSONAL"}
                                                    canEditReminder={canEditExpenseContent(expense)}
                                                    paymentUpdating={paymentUpdatingIds.includes(
                                                        expense.id
                                                    )}
                                                    onTogglePaid={() =>
                                                        void togglePersonalPayment(expense)
                                                    }
                                                    onReminder={() => openReminder(expense)}
                                                    proofUploading={proofUploadingIds.includes(
                                                        expense.id
                                                    )}
                                                    onProofUpload={(file) =>
                                                        void handleProofUpload(expense, file)
                                                    }
                                                />
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee9f0] px-4 py-3">
                            <p className="text-xs text-[#625c66]" aria-live="polite">
                                Total das despesas exibidas:{" "}
                                <strong className="text-[#29252d]">
                                    {formatCurrency(
                                        visibleExpenses.reduce(
                                            (sum, item) => sum + amountToCents(item.amount),
                                            0
                                        ) / 100
                                    )}
                                </strong>
                            </p>
                            <div className="flex flex-wrap justify-end gap-2">
                                <button
                                    type="button"
                                    disabled={
                                        loading ||
                                        expenses.length === 0 ||
                                        !expenses.some(canEditExpenseContent)
                                    }
                                    onClick={() => openReminder()}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#4e812f] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#3e6b25] disabled:opacity-50"
                                >
                                    <Plus size={14} /> Adicionar lembrete
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void openAllSubgroups()}
                                    disabled={loading || homes.length === 0}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#4e812f] px-3 py-2 text-[11px] font-medium text-[#3e6b25] hover:bg-[#f0f7ec] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <House size={14} /> Visualizar todos os subgrupos
                                </button>
                                <button
                                    type="button"
                                    onClick={openSubgroupModal}
                                    disabled={loading || !canEditAnyHouseContent}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#4e812f] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#3e6b25] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Plus size={14} /> Criar subgrupo
                                </button>
                                <button
                                    type="button"
                                    onClick={openCreateModal}
                                    disabled={
                                        loading || (scope === "HOME" && !canEditAnyHouseContent)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#4e812f] px-3 py-2 text-[11px] font-medium text-white hover:bg-[#3e6b25] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Plus size={14} /> Adicionar Despesa
                                </button>
                            </div>
                        </div>
                    </section>
                </main>
            </div>

            {summaryModal && (
                <ExpenseSummaryDialog
                    type={summaryModal}
                    expenses={expenses}
                    onClose={() => setSummaryModal(null)}
                    onSelectExpense={(expense) => {
                        setSummaryModal(null);
                        openEditModal(expense);
                    }}
                />
            )}

            {recurrenceExpense?.recurrence && (
                <ExpenseRecurrenceModal
                    key={recurrenceExpense.recurrence.id}
                    expense={recurrenceExpense}
                    members={
                        subgroups.find((group) => group.id === recurrenceExpense.subgroup?.id)
                            ?.memberDetails ?? []
                    }
                    onClose={() => setRecurrenceExpense(null)}
                    onSaved={(recurrence) => {
                        setExpenses((items) =>
                            items.map((item) =>
                                item.recurrence?.id === recurrence.id
                                    ? { ...item, recurrence: { ...item.recurrence, ...recurrence } }
                                    : item
                            )
                        );
                        setRecurrenceExpense((current) =>
                            current?.recurrence?.id === recurrence.id
                                ? {
                                      ...current,
                                      recurrence: { ...current.recurrence, ...recurrence },
                                  }
                                : current
                        );
                    }}
                    onEnded={(id) => {
                        setExpenses((items) =>
                            items.map((item) =>
                                item.recurrence?.id === id
                                    ? {
                                          ...item,
                                          recurrence: {
                                              ...item.recurrence,
                                              status: "ENDED",
                                              manuallyEnded: true,
                                          },
                                      }
                                    : item
                            )
                        );
                        setRecurrenceExpense(null);
                    }}
                />
            )}

            {modal && (
                <ExpenseModal
                    mode={modal.mode}
                    expense={modal.mode === "edit" ? modal.expense : null}
                    form={form}
                    scope={scope}
                    homes={editableHomes}
                    subgroups={subgroups}
                    saving={saving}
                    error={formError}
                    proofUploading={
                        modal.mode === "edit" && proofUploadingIds.includes(modal.expense.id)
                    }
                    onProofUpload={(file) => {
                        if (modal.mode === "edit") void handleProofUpload(modal.expense, file);
                    }}
                    onChange={setForm}
                    onClose={() => setModal(null)}
                    onManageRecurrence={() => {
                        if (modal.mode === "edit") {
                            setRecurrenceExpense(modal.expense);
                            setModal(null);
                        }
                    }}
                    onDelete={
                        modal.mode === "edit" ? () => setExpenseToDelete(modal.expense) : undefined
                    }
                    onSubmit={handleSubmit}
                />
            )}

            {subgroupModalOpen && (
                <SubgroupModal
                    editing={!!editingSubgroup}
                    expenses={expenses.filter(
                        (expense) => expense.subgroup?.id === editingSubgroup?.id
                    )}
                    draftExpenses={subgroupExpenseDrafts}
                    proofUploadingIds={proofUploadingIds}
                    homes={editableHomes}
                    homeId={subgroupHomeId}
                    name={subgroupName}
                    members={homeMembers}
                    selectedMemberIds={selectedMemberIds}
                    loadingMembers={membersLoading}
                    saving={subgroupSaving}
                    error={subgroupError}
                    onHomeChange={(homeId) => {
                        setSubgroupHomeId(homeId);
                        setSelectedMemberIds([]);
                        setSubgroupError("");
                        void loadHomeMembers(homeId);
                    }}
                    onNameChange={setSubgroupName}
                    onDraftExpensesChange={setSubgroupExpenseDrafts}
                    onEditExpense={(expense) => {
                        setSubgroupModalOpen(false);
                        setEditingSubgroup(null);
                        openEditModal(expense);
                    }}
                    onProofUpload={(expense, file) => void handleProofUpload(expense, file)}
                    onToggleMember={(memberId) =>
                        setSelectedMemberIds((ids) =>
                            ids.includes(memberId)
                                ? ids.filter((id) => id !== memberId)
                                : [...ids, memberId]
                        )
                    }
                    onClose={() => {
                        setSubgroupModalOpen(false);
                        setEditingSubgroup(null);
                    }}
                    onSubmit={handleCreateSubgroup}
                />
            )}

            {subgroupViewerOpen && (
                <SubgroupListModal
                    groups={allSubgroups}
                    expenses={expenses}
                    loading={allSubgroupsLoading}
                    canEditGroup={(group) => scope === "HOME" && canEditHomeContent(group.homeId)}
                    onEdit={openEditSubgroup}
                    onEditExpense={(expense) => {
                        setSubgroupViewerOpen(false);
                        openEditModal(expense);
                    }}
                    onProofUpload={(expense, file) => void handleProofUpload(expense, file)}
                    proofUploadingIds={proofUploadingIds}
                    onClose={() => setSubgroupViewerOpen(false)}
                />
            )}

            {reminderDialog && (
                <ExpenseReminderModal
                    key={`${reminderDialog.mode}-${reminderDialog.expenseId ?? "new"}`}
                    mode={reminderDialog.mode}
                    expenseId={reminderDialog.expenseId}
                    expenses={expenses}
                    canEditExpense={canEditExpenseContent}
                    onModeChange={(mode, expenseId) => setReminderDialog({ mode, expenseId })}
                    onClose={() => setReminderDialog(null)}
                    onSaved={(expenseId, reminder) => {
                        saveReminderToList(expenseId, reminder);
                        setReminderDialog(null);
                    }}
                    onDeleted={(expenseId) => {
                        saveReminderToList(expenseId, null);
                        setReminderDialog(null);
                    }}
                />
            )}

            {expenseToDelete && (
                <DeleteExpenseDialog
                    expense={expenseToDelete}
                    deleting={deleting}
                    onCancel={() => setExpenseToDelete(null)}
                    onConfirm={confirmDelete}
                />
            )}
        </div>
    );
}

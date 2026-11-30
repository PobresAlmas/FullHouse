export type ExpenseRecurrenceFrequency = "WEEKLY" | "MONTHLY" | "YEARLY";

function parseDateOnly(value: string | Date) {
    if (value instanceof Date) {
        return {
            year: value.getUTCFullYear(),
            month: value.getUTCMonth(),
            day: value.getUTCDate(),
        };
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) throw new RangeError("Invalid expense recurrence date");
    const [, yearText, monthText, dayText] = match;
    const year = Number(yearText);
    const month = Number(monthText) - 1;
    const day = Number(dayText);
    const date = new Date(Date.UTC(year, month, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month ||
        date.getUTCDate() !== day
    ) {
        throw new RangeError("Invalid expense recurrence date");
    }
    return { year, month, day };
}

export function isValidExpenseDateOnly(value: string) {
    try {
        parseDateOnly(value);
        return true;
    } catch {
        return false;
    }
}

function dateOnlyString(year: number, month: number, day: number) {
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function nextExpenseOccurrence(
    startDate: string | Date,
    frequency: ExpenseRecurrenceFrequency,
    index: number
) {
    if (!Number.isInteger(index) || index < 1) throw new RangeError("Invalid recurrence index");
    const start = parseDateOnly(startDate);
    if (frequency === "WEEKLY") {
        const date = new Date(Date.UTC(start.year, start.month, start.day + 7 * index));
        return dateOnlyString(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    }
    if (frequency === "MONTHLY") {
        const monthIndex = start.month + index;
        const year = start.year + Math.floor(monthIndex / 12);
        const month = monthIndex % 12;
        const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        return dateOnlyString(year, month, Math.min(start.day, lastDay));
    }
    if (frequency === "YEARLY") {
        const year = start.year + index;
        const lastDay = new Date(Date.UTC(year, start.month + 1, 0)).getUTCDate();
        return dateOnlyString(year, start.month, Math.min(start.day, lastDay));
    }
    throw new RangeError("Invalid expense recurrence frequency");
}

export function businessMonthEnd(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Fortaleza",
        year: "numeric",
        month: "numeric",
    }).formatToParts(now);
    const year = Number(parts.find((part) => part.type === "year")?.value);
    const month = Number(parts.find((part) => part.type === "month")?.value);
    return dateOnlyString(year, month - 1, new Date(Date.UTC(year, month, 0)).getUTCDate());
}

export function isRecurrenceDateDue(date: string, through: string, endDate?: string | null) {
    return date <= through && (!endDate || date <= endDate);
}

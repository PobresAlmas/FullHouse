import { describe, expect, it } from "vitest";
import {
    businessMonthEnd,
    isRecurrenceDateDue,
    nextExpenseOccurrence,
} from "./expense-recurrence-calendar.js";

describe("expense recurrence calendar", () => {
    it("anchors monthly occurrences to the original day across short months", () => {
        expect(nextExpenseOccurrence("2027-01-31", "MONTHLY", 1)).toBe("2027-02-28");
        expect(nextExpenseOccurrence("2027-01-31", "MONTHLY", 2)).toBe("2027-03-31");
    });

    it("returns to February 29 in a leap year for yearly series", () => {
        expect(nextExpenseOccurrence("2028-02-29", "YEARLY", 1)).toBe("2029-02-28");
        expect(nextExpenseOccurrence("2028-02-29", "YEARLY", 4)).toBe("2032-02-29");
    });

    it("uses civil weekly dates and inclusive end dates", () => {
        expect(nextExpenseOccurrence("2026-12-25", "WEEKLY", 1)).toBe("2027-01-01");
        expect(isRecurrenceDateDue("2027-03-10", "2027-03-31", "2027-03-10")).toBe(true);
        expect(isRecurrenceDateDue("2027-04-10", "2027-04-30", "2027-03-10")).toBe(false);
    });

    it("finds the end of the current Fortaleza calendar month", () => {
        expect(businessMonthEnd(new Date("2027-03-01T02:30:00.000Z"))).toBe("2027-02-28");
    });
});

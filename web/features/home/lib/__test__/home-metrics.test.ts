import { describe, expect, it } from "vitest";
import {
    dayInBusinessTime,
    getHomeTaskMetrics,
    getHomeTaskPeriodBounds,
    getHomeTasksForPeriod,
    weekStart,
} from "../home-metrics";

describe("home metrics", () => {
    it("uses the configured Fortaleza timezone around the UTC day boundary", () => {
        expect(dayInBusinessTime(new Date("2026-01-05T02:59:59.999Z"))).toBe("2026-01-04");
        expect(dayInBusinessTime(new Date("2026-01-05T03:00:00.000Z"))).toBe("2026-01-05");
    });

    it("starts weeks on Monday, including dates near year boundaries", () => {
        expect(weekStart("2026-01-04")).toBe("2025-12-29");
        expect(weekStart("2026-01-05")).toBe("2026-01-05");
    });

    it("separates overdue and today's tasks and calculates weekly completion without double counting", () => {
        const metrics = getHomeTaskMetrics(
            [
                { dueAt: "2026-01-02T12:00:00Z", status: "PENDENTE", completedAt: null },
                { dueAt: "2026-01-06T12:00:00Z", status: "PENDENTE", completedAt: null },
                { dueAt: "2026-01-08T12:00:00Z", status: "EM_ANDAMENTO", completedAt: null },
                {
                    dueAt: "2026-01-05T12:00:00Z",
                    status: "CONCLUIDA",
                    completedAt: "2026-01-05T13:00:00Z",
                },
                { dueAt: "2026-01-05T12:00:00Z", status: "CANCELADA", completedAt: null },
            ],
            "2026-01-05"
        );

        expect(metrics.overdue).toHaveLength(1);
        expect(metrics.today).toHaveLength(0);
        expect(metrics.completedWeek).toBe(1);
        expect(metrics.scheduledWeek).toBe(3);
        expect(metrics.progress).toBe(25);
    });

    it("returns zero progress when the week has no counted tasks", () => {
        expect(getHomeTaskMetrics([], "2026-01-05").progress).toBe(0);
    });

    it("calculates civil period bounds across month and year boundaries", () => {
        expect(getHomeTaskPeriodBounds("WEEK", "2026-03-01")).toEqual({
            start: "2026-02-23",
            end: "2026-03-02",
        });
        expect(getHomeTaskPeriodBounds("MONTH", "2024-02-29")).toEqual({
            start: "2024-02-01",
            end: "2024-03-01",
        });
        expect(getHomeTaskPeriodBounds("MONTH", "2026-02-28").end).toBe("2026-03-01");
        expect(getHomeTaskPeriodBounds("MONTH", "2026-04-30").end).toBe("2026-05-01");
        expect(getHomeTaskPeriodBounds("MONTH", "2026-01-31").end).toBe("2026-02-01");
        expect(getHomeTaskPeriodBounds("MONTH", "2026-12-31").end).toBe("2027-01-01");
    });

    it("filters only active tasks inside the selected period, excluding overdue tasks", () => {
        const tasks = [
            { dueAt: "2026-03-01T12:00:00Z", status: "PENDENTE" },
            { dueAt: "2026-03-02T12:00:00Z", status: "EM_ANDAMENTO" },
            { dueAt: "2026-03-03T12:00:00Z", status: "CONCLUIDA" },
            { dueAt: "2026-02-28T12:00:00Z", status: "ATRASADA" },
        ];
        expect(getHomeTasksForPeriod(tasks, "WEEK", "2026-03-01")).toHaveLength(2);
    });
});

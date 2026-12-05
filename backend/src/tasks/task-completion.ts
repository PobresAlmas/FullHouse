type TaskPeriodicity = "DIARIA" | "SEMANAL" | "QUINZENAL" | "MENSAL" | "PERSONALIZADA";
type TaskAssignmentType = "FIXA" | "RODIZIO";
type RecurrencePeriodicity = Exclude<TaskPeriodicity, "PERSONALIZADA">;

interface RecurrenceStrategy {
    nextOccurrence(dueAt: Date): Date;
}

class DailyRecurrenceStrategy implements RecurrenceStrategy {
    nextOccurrence(dueAt: Date) {
        const nextDueAt = new Date(dueAt);
        nextDueAt.setUTCDate(nextDueAt.getUTCDate() + 1);
        return nextDueAt;
    }
}

class WeeklyRecurrenceStrategy implements RecurrenceStrategy {
    nextOccurrence(dueAt: Date) {
        const nextDueAt = new Date(dueAt);
        nextDueAt.setUTCDate(nextDueAt.getUTCDate() + 7);
        return nextDueAt;
    }
}

class BiweeklyRecurrenceStrategy implements RecurrenceStrategy {
    nextOccurrence(dueAt: Date) {
        const nextDueAt = new Date(dueAt);
        nextDueAt.setUTCDate(nextDueAt.getUTCDate() + 14);
        return nextDueAt;
    }
}

class MonthlyRecurrenceStrategy implements RecurrenceStrategy {
    nextOccurrence(dueAt: Date) {
        const nextDueAt = new Date(dueAt);
        const dayOfMonth = nextDueAt.getUTCDate();
        nextDueAt.setUTCDate(1);
        nextDueAt.setUTCMonth(nextDueAt.getUTCMonth() + 1);
        const lastDayOfMonth = new Date(
            Date.UTC(nextDueAt.getUTCFullYear(), nextDueAt.getUTCMonth() + 1, 0)
        ).getUTCDate();
        nextDueAt.setUTCDate(Math.min(dayOfMonth, lastDayOfMonth));
        return nextDueAt;
    }
}

const recurrenceStrategies: Record<RecurrencePeriodicity, RecurrenceStrategy> = {
    DIARIA: new DailyRecurrenceStrategy(),
    SEMANAL: new WeeklyRecurrenceStrategy(),
    QUINZENAL: new BiweeklyRecurrenceStrategy(),
    MENSAL: new MonthlyRecurrenceStrategy(),
};

export type TaskCompletionPlan = {
    completedAt: Date;
    nextOccurrence: {
        dueAt: Date;
        assigneeId: string | null;
        rotationOrder: number | null;
        reminder: {
            userId: string;
            title: string;
            minutesBefore: number;
        } | null;
    } | null;
};

export function planTaskCompletion(input: {
    completedAt: Date;
    dueAt: Date;
    recurrenceEndAt?: Date | null;
    repeats: boolean;
    periodicity: TaskPeriodicity;
    assignmentType: TaskAssignmentType;
    rotation: { memberId: string; userId: string }[];
    currentRotationOrder: number | null;
    currentAssigneeId: string | null;
    currentAssigneeUserId: string | undefined;
    reminderAt: Date | undefined;
    title: string;
    currentUserId: string;
}): TaskCompletionPlan {
    if (!input.repeats) {
        return { completedAt: input.completedAt, nextOccurrence: null };
    }

    const nextDueAt = getNextOccurrenceDate(input.dueAt, input.periodicity);
    if (input.recurrenceEndAt && nextDueAt.getTime() > input.recurrenceEndAt.getTime()) {
        return { completedAt: input.completedAt, nextOccurrence: null };
    }
    const rotation = input.assignmentType === "RODIZIO" ? input.rotation : [];
    const nextOrder = rotation.length
        ? ((input.currentRotationOrder ?? 0) + 1) % rotation.length
        : 0;
    const nextMember = rotation[nextOrder];
    const reminderMinutesBefore = getReminderLeadMinutes(input.dueAt, input.reminderAt);

    return {
        completedAt: input.completedAt,
        nextOccurrence: {
            dueAt: nextDueAt,
            assigneeId: nextMember?.memberId ?? input.currentAssigneeId,
            rotationOrder: rotation.length ? nextOrder : null,
            reminder:
                reminderMinutesBefore === null
                    ? null
                    : {
                          userId:
                              nextMember?.userId ??
                              input.currentAssigneeUserId ??
                              input.currentUserId,
                          title: input.title,
                          minutesBefore: reminderMinutesBefore,
                      },
        },
    };
}

export function getNextOccurrenceDate(dueAt: Date, periodicity: TaskPeriodicity) {
    if (periodicity === "PERSONALIZADA") {
        throw new Error("A frequência personalizada não pode ser recorrente.");
    }
    const strategy = recurrenceStrategies[periodicity as RecurrencePeriodicity];
    if (!strategy) throw new Error(`Frequência de recorrência não suportada: ${periodicity}.`);
    return strategy.nextOccurrence(dueAt);
}

export function getReminderLeadMinutes(dueAt: Date, reminderAt: Date | undefined) {
    if (!reminderAt) return null;
    return Math.max(0, Math.round((dueAt.getTime() - reminderAt.getTime()) / 60_000));
}

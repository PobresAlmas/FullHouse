import type { TaskAssignmentType, TaskPeriodicity } from "@/features/tasks/api/tasks.api";

export type TaskFormState = {
    title: string;
    description: string;
    tags: string[];
    assigneeId: string;
    assignmentType: TaskAssignmentType;
    assigneeIds: string[];
    color: string;
    dueAt: string;
    repeats: boolean;
    recurrenceEndAt: string;
    periodicity: TaskPeriodicity;
    hasReminder: boolean;
    reminderMinutesBefore: string;
    visibility?: "PUBLICA" | "PRIVADA";
};

export const periodicityLabels: Record<TaskPeriodicity, string> = {
    DIARIA: "Diariamente",
    SEMANAL: "Semanalmente",
    QUINZENAL: "A cada duas semanas",
    MENSAL: "Mensalmente",
    PERSONALIZADA: "Personalizada",
};

export const tagColors = [
    "bg-violet-100 text-violet-700",
    "bg-pink-100 text-pink-700",
    "bg-amber-100 text-amber-800",
    "bg-emerald-100 text-emerald-700",
    "bg-sky-100 text-sky-700",
    "bg-yellow-100 text-yellow-800",
];

export const tagDotColors = [
    "bg-violet-500",
    "bg-pink-500",
    "bg-amber-500",
    "bg-emerald-500",
    "bg-sky-500",
    "bg-yellow-500",
];

export const inputClass =
    "w-full rounded-lg border border-[#d3cbd7] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#4f7f63] focus:ring-2 focus:ring-[#4f7f63]/15";

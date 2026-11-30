"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Bell, Check, X } from "lucide-react";
import { SystemSelect } from "@/components/ui/system-select";
import { UserAvatar } from "@/components/ui/user-avatar";
import type {
    TaskAssignmentType,
    TaskMember,
    TaskPeriodicity,
} from "@/features/tasks/api/tasks.api";
import { recurrenceEndDateError } from "../lib/tasks.utils";
import { inputClass, periodicityLabels, tagColors, type TaskFormState } from "./task-form";

export function TaskModal({
    form,
    members,
    myMemberId,
    canAssignOthers,
    existingTags,
    editing,
    saving,
    error,
    hasResidence,
    onChange,
    onClose,
    onSubmit,
}: {
    form: TaskFormState;
    members: TaskMember[];
    myMemberId: string;
    canAssignOthers: boolean;
    existingTags: string[];
    editing: boolean;
    saving: boolean;
    error: string;
    hasResidence: boolean;
    onChange: <K extends keyof TaskFormState>(key: K, value: TaskFormState[K]) => void;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
    const [tagDraft, setTagDraft] = useState("");
    const formErrorRef = useRef<HTMLParagraphElement>(null);
    const isPrivateResidenceTask = hasResidence && form.visibility === "PRIVADA";
    const canChooseAssignee = canAssignOthers && !isPrivateResidenceTask;
    const recurrenceError = form.repeats
        ? recurrenceEndDateError(form.dueAt, form.recurrenceEndAt)
        : "";

    useEffect(() => {
        if (error) formErrorRef.current?.focus();
    }, [error]);
    function addTag(value: string) {
        const normalized = value.trim();
        if (!normalized) return;
        const exists = form.tags.some(
            (tag) => tag.toLocaleLowerCase("pt-BR") === normalized.toLocaleLowerCase("pt-BR")
        );
        if (!exists) onChange("tags", [...form.tags, normalized]);
        setTagDraft("");
    }
    function toggleMember(memberId: string) {
        if (form.assignmentType === "RODIZIO") {
            onChange(
                "assigneeIds",
                form.assigneeIds.includes(memberId)
                    ? form.assigneeIds.filter((id) => id !== memberId)
                    : [...form.assigneeIds, memberId]
            );
        } else {
            onChange("assigneeId", memberId);
        }
    }
    return (
        <div
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/30 p-4"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="task-modal-title"
                className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-[530px] overflow-y-auto rounded-2xl bg-[#fffaff] p-5 shadow-2xl md:p-7"
            >
                <div className="mb-4 flex items-start justify-between">
                    <div>
                        <h2 id="task-modal-title" className="text-xl font-semibold">
                            {editing ? "Editar tarefa" : "Nova tarefa"}
                        </h2>
                        <p className="mt-1 text-[11px] text-[#625c66]">
                            {hasResidence
                                ? "Cadastre uma tarefa para a casa e defina quem é o responsável"
                                : "Organize sua rotina com uma tarefa pessoal."}
                        </p>
                    </div>
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={onClose}
                        className="rounded-lg p-1 text-[#77717c] hover:bg-[#f2edf3]"
                    >
                        <X size={18} />
                    </button>
                </div>
                <form onSubmit={onSubmit} className="grid gap-3">
                    {!hasResidence && (
                        <p
                            role="status"
                            className="rounded-lg border border-[#d8e7d1] bg-[#f0f6ed] p-2.5 text-xs text-[#456b35]"
                        >
                            Esta tarefa ficará vinculada somente ao seu perfil pessoal.
                        </p>
                    )}
                    <label className="grid gap-1.5 text-[11px] font-medium">
                        Título *
                        <input
                            autoFocus
                            required
                            maxLength={150}
                            value={form.title}
                            onChange={(event) => onChange("title", event.target.value)}
                            className={inputClass}
                        />
                    </label>
                    <label className="grid gap-1.5 text-[11px] font-medium">
                        Descrição
                        <textarea
                            maxLength={2000}
                            rows={2}
                            value={form.description}
                            onChange={(event) => onChange("description", event.target.value)}
                            className={`${inputClass} resize-y`}
                        />
                    </label>
                    <div className="grid gap-2 text-[11px] font-medium">
                        <label htmlFor="task-tag-input">Tags</label>
                        <div className="flex gap-2">
                            <input
                                id="task-tag-input"
                                value={tagDraft}
                                onChange={(event) => setTagDraft(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                        event.preventDefault();
                                        addTag(tagDraft);
                                    }
                                }}
                                placeholder="Digite uma tag"
                                className={inputClass}
                            />
                            <button
                                type="button"
                                onClick={() => addTag(tagDraft)}
                                className="shrink-0 rounded-lg border border-[#4e812f] px-3 text-xs font-semibold text-[#356a22]"
                            >
                                + Nova tag
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5" aria-label="Tags selecionadas">
                            {form.tags.map((tag, index) => (
                                <button
                                    key={tag}
                                    type="button"
                                    aria-pressed="true"
                                    onClick={() =>
                                        onChange(
                                            "tags",
                                            form.tags.filter((item) => item !== tag)
                                        )
                                    }
                                    className={`rounded-full px-2.5 py-1 text-[10px] ${tagColors[index % tagColors.length]}`}
                                >
                                    {tag} ×
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5" aria-label="Sugestões de tags">
                            {existingTags
                                .filter((tag) => !form.tags.includes(tag))
                                .map((tag, index) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        aria-pressed="false"
                                        onClick={() => addTag(tag)}
                                        className={`rounded-full border border-[#d7ceda] px-2.5 py-1 text-[10px] ${tagColors[index % tagColors.length]}`}
                                    >
                                        {tag}
                                    </button>
                                ))}
                        </div>
                    </div>
                    {hasResidence && (
                        <fieldset className="grid gap-2 text-[11px] font-medium">
                            <legend>Visibilidade</legend>
                            <div className="flex flex-wrap gap-2">
                                {(
                                    [
                                        ["PUBLICA", "Comunitária"],
                                        ["PRIVADA", "Privada"],
                                    ] as const
                                ).map(([value, label]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={form.visibility === value}
                                        onClick={() => onChange("visibility", value)}
                                        className={`rounded-full border px-3 py-1.5 text-xs ${form.visibility === value ? "border-[#4e812f] bg-[#e7f1e1] text-[#264d18]" : "border-[#d7ceda] bg-white text-[#514c56]"}`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </fieldset>
                    )}
                    {hasResidence && (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="grid gap-1.5 text-[11px] font-medium">
                                Atribuição
                                <SystemSelect
                                    value={form.assignmentType}
                                    onChange={(event) =>
                                        onChange(
                                            "assignmentType",
                                            event.target.value as TaskAssignmentType
                                        )
                                    }
                                    className={inputClass}
                                >
                                    <option value="FIXA">Responsável fixo</option>
                                    {canChooseAssignee && (
                                        <option value="RODIZIO">Rodízio entre moradores</option>
                                    )}
                                </SystemSelect>
                            </label>
                            <label className="grid gap-1.5 text-[11px] font-medium">
                                Cor da tarefa
                                <input
                                    type="color"
                                    value={form.color}
                                    onChange={(event) => onChange("color", event.target.value)}
                                    className="h-10 w-full rounded-lg border border-[#d3cbd7] bg-white p-1"
                                />
                            </label>
                        </div>
                    )}
                    {hasResidence && (
                        <fieldset className="grid gap-2 text-[11px] font-medium">
                            <legend>
                                {form.assignmentType === "RODIZIO"
                                    ? "Responsáveis · ordem do rodízio (selecione ao menos 2)"
                                    : "Responsável *"}
                            </legend>
                            <div className="flex flex-wrap gap-2">
                                {members
                                    .filter(
                                        (member) => canChooseAssignee || member.id === myMemberId
                                    )
                                    .map((member) => {
                                        const selected =
                                            form.assignmentType === "RODIZIO"
                                                ? form.assigneeIds.includes(member.id)
                                                : form.assigneeId === member.id;
                                        return (
                                            <button
                                                key={member.id}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() => toggleMember(member.id)}
                                                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${selected ? "border-[#4e812f] bg-[#b9dda8] text-[#203c17]" : "border-[#d7ceda] bg-white text-[#302a32]"}`}
                                            >
                                                <span aria-hidden="true">
                                                    <UserAvatar
                                                        name={member.name}
                                                        photo={member.photo}
                                                        backgroundColor={
                                                            member.avatarBackgroundColor
                                                        }
                                                        size="xs"
                                                        shape="circle"
                                                    />
                                                </span>
                                                {member.name}
                                            </button>
                                        );
                                    })}
                            </div>
                            {!canChooseAssignee && (
                                <p className="text-[10px] text-[#514c56]">
                                    {isPrivateResidenceTask
                                        ? "A tarefa privada da casa fica atribuída a você."
                                        : "Você pode atribuir esta tarefa somente a si mesmo."}
                                </p>
                            )}
                        </fieldset>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="grid gap-1.5 text-[11px] font-medium">
                            Data e horário
                            <input
                                required
                                type="datetime-local"
                                value={form.dueAt}
                                onChange={(event) => onChange("dueAt", event.target.value)}
                                className={inputClass}
                            />
                        </label>
                        <label className="grid gap-1.5 text-[11px] font-medium">
                            Repetição
                            <SystemSelect
                                value={form.repeats ? form.periodicity : "NUNCA"}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    onChange("repeats", value !== "NUNCA");
                                    if (value !== "NUNCA")
                                        onChange("periodicity", value as TaskPeriodicity);
                                }}
                                className={inputClass}
                            >
                                <option value="NUNCA">Não repetir</option>
                                {(
                                    [
                                        "DIARIA",
                                        "SEMANAL",
                                        "QUINZENAL",
                                        "MENSAL",
                                    ] as TaskPeriodicity[]
                                ).map((value) => (
                                    <option key={value} value={value}>
                                        {periodicityLabels[value]}
                                    </option>
                                ))}
                            </SystemSelect>
                        </label>
                    </div>
                    {form.repeats && (
                        <div className="grid gap-1">
                            <label
                                htmlFor="task-recurrence-end-at"
                                className="grid gap-1.5 text-[11px] font-medium"
                            >
                                Repetir até (opcional)
                                <input
                                    id="task-recurrence-end-at"
                                    type="date"
                                    value={form.recurrenceEndAt}
                                    min={form.dueAt ? form.dueAt.slice(0, 10) : undefined}
                                    onChange={(event) =>
                                        onChange("recurrenceEndAt", event.target.value)
                                    }
                                    aria-invalid={Boolean(recurrenceError)}
                                    aria-describedby="task-recurrence-end-help task-recurrence-end-error"
                                    className={inputClass}
                                />
                            </label>
                            <p
                                id="task-recurrence-end-help"
                                className="text-[10px] font-normal text-[#625c66]"
                            >
                                Deixe em branco para repetir sem data final.
                            </p>
                            {recurrenceError && (
                                <p
                                    id="task-recurrence-end-error"
                                    role="alert"
                                    className="text-[10px] font-medium text-red-700"
                                >
                                    {recurrenceError}
                                </p>
                            )}
                        </div>
                    )}
                    <label className="flex items-center gap-3 rounded-lg bg-[#e9e8e8] px-3 py-2.5 text-[11px]">
                        <Bell size={16} className="shrink-0" />
                        <span className="flex-1">
                            <strong className="block">Lembrete</strong>
                            <span className="text-[10px] text-[#625c66]">
                                Notificar os responsáveis antes do prazo
                            </span>
                        </span>
                        <input
                            type="checkbox"
                            checked={form.hasReminder}
                            onChange={(event) => onChange("hasReminder", event.target.checked)}
                            className="size-4 accent-[#4e812f]"
                        />
                    </label>
                    {form.hasReminder && (
                        <label className="grid gap-1.5 text-[11px] font-medium">
                            Avisar com antecedência
                            <SystemSelect
                                value={form.reminderMinutesBefore}
                                onChange={(event) =>
                                    onChange("reminderMinutesBefore", event.target.value)
                                }
                                className={inputClass}
                            >
                                <option value="10">10 minutos antes</option>
                                <option value="30">30 minutos antes</option>
                                <option value="60">1 hora antes</option>
                                <option value="1440">1 dia antes</option>
                                <option value="10080">1 semana antes</option>
                            </SystemSelect>
                        </label>
                    )}
                    {error && (
                        <p
                            ref={formErrorRef}
                            role="alert"
                            tabIndex={-1}
                            className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700"
                        >
                            {error}
                        </p>
                    )}
                    <div className="mt-1 flex flex-wrap justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-[#cfc7d3] px-4 py-2 text-xs"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4e812f] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                        >
                            <Check size={14} />
                            {saving ? "Salvando…" : editing ? "Salvar alterações" : "Salvar tarefa"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}

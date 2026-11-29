"use client";

import { useState } from "react";
import { LoadingPlaceholder } from "@/components/ui/loading-placeholder";
import { SystemSelect } from "@/components/ui/system-select";
import type { Task, TaskExchangeRequest } from "@/features/tasks/api/tasks.api";

function formatDate(
    value: string,
    options: Intl.DateTimeFormatOptions = { dateStyle: "short", timeStyle: "short" }
) {
    return new Intl.DateTimeFormat("pt-BR", options).format(new Date(value));
}

export function ExchangeRequests({
    requests,
    loading,
    tasks,
    myMemberId,
    respondingRequestId,
    onRespond,
}: {
    requests: TaskExchangeRequest[];
    loading: boolean;
    tasks: Task[];
    myMemberId: string;
    respondingRequestId: string;
    onRespond: (
        request: TaskExchangeRequest,
        status: "ACEITA" | "RECUSADA",
        targetTaskId?: string,
        acceptWithoutTarget?: boolean
    ) => void;
}) {
    const [selectedTasks, setSelectedTasks] = useState<Record<string, string>>({});
    const ownOpenTasks = tasks.filter(
        (task) =>
            task.scope !== "INDIVIDUAL" &&
            task.assignee?.id === myMemberId &&
            ["PENDENTE", "EM_ANDAMENTO", "ATRASADA"].includes(task.status)
    );
    const incoming = requests.filter(
        (request) => request.incoming && request.status === "PENDENTE"
    );
    return (
        <section className="rounded-xl border border-[#e9e2eb] bg-[#fffaff] p-4">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[11px] font-semibold">Solicitações de troca</h2>
                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700">
                    {incoming.length} novas
                </span>
            </div>
            {loading ? (
                <LoadingPlaceholder label="Carregando solicitações…" />
            ) : requests.length === 0 ? (
                <p className="py-5 text-center text-xs text-[#625c66]">
                    Nenhuma solicitação de troca.
                </p>
            ) : (
                requests.map((request) => {
                    const recipientTaskChoices = ownOpenTasks.filter(
                        (candidate) => candidate.id !== request.task.id
                    );
                    const selectedTargetTaskId =
                        selectedTasks[request.id] ?? request.targetTask?.id ?? "";
                    const selectedTarget = recipientTaskChoices.find(
                        (candidate) => candidate.id === selectedTargetTaskId
                    );
                    return (
                        <article
                            key={request.id}
                            className="mb-2 rounded-lg border border-[#d1c9d3] bg-white p-3 last:mb-0"
                        >
                            <div className="mb-2 flex items-center gap-2">
                                <span className="grid size-7 place-items-center rounded-full bg-[#356a22] text-xs font-semibold text-white">
                                    {request.requester.slice(0, 1).toUpperCase()}
                                </span>
                                <p className="text-xs text-[#302a32]">
                                    <strong>{request.requester}</strong>{" "}
                                    {request.incoming
                                        ? "propôs trocar tarefas com você:"
                                        : `proposta para ${request.recipient}:`}
                                </p>
                            </div>
                            <div className="grid grid-cols-[1fr_24px_1fr] items-center gap-1 text-xs">
                                <div className="min-w-0 rounded-md bg-[#eee9f0] px-2 py-2">
                                    <span className="block truncate font-medium">
                                        {request.task.title}
                                    </span>
                                    <span className="text-[#514c56]">
                                        {formatDate(request.task.dueAt, { dateStyle: "medium" })}
                                    </span>
                                </div>
                                <span className="text-center text-[#356a22]" aria-label="troca por">
                                    ⇄
                                </span>
                                {request.incoming && request.status === "PENDENTE" ? (
                                    recipientTaskChoices.length > 0 ? (
                                        <label className="min-w-0 rounded-md bg-[#f4f0f5] px-2 py-2 text-[#514c56]">
                                            <span className="mb-1 block text-[10px]">
                                                {request.targetTask
                                                    ? "Tarefa sugerida · confirme ou altere"
                                                    : "Sua tarefa"}
                                            </span>
                                            <SystemSelect
                                                aria-label={`Escolher tarefa para trocar com ${request.requester}`}
                                                value={selectedTargetTaskId}
                                                onChange={(event) =>
                                                    setSelectedTasks((current) => ({
                                                        ...current,
                                                        [request.id]: event.target.value,
                                                    }))
                                                }
                                                className="w-full rounded border border-[#d1c9d3] bg-white px-1.5 py-1 text-[11px] text-[#302a32]"
                                            >
                                                <option value="">Escolha uma tarefa…</option>
                                                {recipientTaskChoices.map((candidate) => (
                                                    <option key={candidate.id} value={candidate.id}>
                                                        {candidate.title}
                                                    </option>
                                                ))}
                                            </SystemSelect>
                                        </label>
                                    ) : (
                                        <p className="min-w-0 rounded-md bg-[#f4f0f5] px-2 py-2 text-[10px] text-[#514c56]">
                                            Você não tem outra tarefa aberta para oferecer. Ao
                                            aceitar, ficará responsável apenas por esta tarefa.
                                        </p>
                                    )
                                ) : request.targetTask ? (
                                    <div className="min-w-0 rounded-md bg-[#eee9f0] px-2 py-2">
                                        <span className="block truncate font-medium">
                                            {request.targetTask.title}
                                        </span>
                                        <span className="text-[#514c56]">
                                            {formatDate(request.targetTask.dueAt, {
                                                dateStyle: "medium",
                                            })}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="rounded-md bg-[#f4f0f5] px-2 py-2 text-[#514c56]">
                                        Aguardando escolha do destinatário
                                    </div>
                                )}
                            </div>
                            {request.incoming &&
                                request.status === "PENDENTE" &&
                                selectedTarget && (
                                    <p aria-live="polite" className="mt-2 text-xs text-[#514c56]">
                                        Você ficará com <strong>{request.task.title}</strong>.{" "}
                                        {request.requester} ficará com{" "}
                                        <strong>{selectedTarget.title}</strong>.
                                        {request.targetTask &&
                                        request.targetTask.id !== selectedTarget.id
                                            ? " A tarefa é diferente da sugestão. O solicitante será avisado após o aceite."
                                            : ""}
                                    </p>
                                )}
                            {request.incoming && request.status === "PENDENTE" ? (
                                <div className="mt-2 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => onRespond(request, "RECUSADA")}
                                        disabled={Boolean(respondingRequestId)}
                                        className="rounded-md border border-[#4e812f] px-3 py-1.5 text-xs font-medium text-[#356a22] hover:bg-[#eff7eb] disabled:opacity-50"
                                    >
                                        Recusar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onRespond(
                                                request,
                                                "ACEITA",
                                                recipientTaskChoices.length > 0
                                                    ? selectedTargetTaskId || undefined
                                                    : undefined,
                                                recipientTaskChoices.length === 0
                                            )
                                        }
                                        disabled={
                                            Boolean(respondingRequestId) ||
                                            (recipientTaskChoices.length > 0 && !selectedTarget)
                                        }
                                        className="rounded-md bg-[#4e812f] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3e6b25] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {recipientTaskChoices.length === 0
                                            ? "Aceitar tarefa"
                                            : "Aceitar troca"}
                                    </button>
                                </div>
                            ) : (
                                <p className="mt-2 text-right text-xs text-[#514c56]">
                                    {request.status === "PENDENTE"
                                        ? "Aguardando resposta"
                                        : request.status === "ACEITA"
                                          ? request.targetTask
                                              ? "Troca aceita"
                                              : "Tarefa aceita sem troca"
                                          : request.status === "RECUSADA"
                                            ? "Recusada"
                                            : "Encerrada"}
                                </p>
                            )}
                        </article>
                    );
                })
            )}
        </section>
    );
}

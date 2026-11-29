import { Injectable } from "@nestjs/common";
import { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateTaskDto, TaskAssignmentType, TaskPeriodicity } from "./dto/create-task.dto.js";
import { TaskListQueryDto } from "./dto/task-list-query.dto.js";
import { UpdateTaskDto } from "./dto/update-task.dto.js";
import type { TaskCompletionPlan } from "./task-completion.js";
import { personalTaskList, visibleHouseTask } from "./task-visibility.js";

const assigneeUserSelect = {
    id: true,
    nome: true,
    apelido: true,
    foto_url: true,
    cor_avatar: true,
} as const;

const taskInclude = {
    definicao_tarefa: {
        include: {
            fila_rodizio: {
                where: { ativo: true },
                orderBy: { ordem: "asc" as const },
                include: { participacao: { select: { usuario_id: true } } },
            },
            participacao: {
                select: { id: true, usuario: { select: { id: true, nome: true, apelido: true } } },
            },
        },
    },
    participacao_instancia_tarefa_responsavel_participacao_idToparticipacao: {
        select: { id: true, usuario: { select: assigneeUserSelect } },
    },
    usuario: { select: assigneeUserSelect },
    lembrete: { where: { enviado: false }, orderBy: { lembrar_em: "asc" as const }, take: 1 },
} as const;

function dateFromIso(value: string) {
    return new Date(value);
}

function dateOnly(value: Date) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function recurrenceRule(repeats: boolean, endAt?: string | null) {
    return { repeats, ...(repeats && endAt ? { endAt } : {}) };
}

@Injectable()
export class TasksRepository {
    constructor(private readonly prisma: PrismaService) {}

    findMembers(residenceId: string) {
        return this.prisma.participacao.findMany({
            where: { casa_id: residenceId, data_saida: null },
            select: {
                id: true,
                papel: true,
                usuario: {
                    select: { nome: true, apelido: true, foto_url: true, cor_avatar: true },
                },
            },
            orderBy: [{ usuario: { nome: "asc" } }, { id: "asc" }],
        });
    }

    findTasks(residenceId: string, query: TaskListQueryDto, userId: string) {
        const definitionWhere = {
            casa_id: residenceId,
            escopo: "CASA",
            ...(query.periodicity ? { periodicidade: query.periodicity } : {}),
            ...(query.search
                ? {
                      OR: [
                          { titulo: { contains: query.search, mode: "insensitive" } },
                          { descricao: { contains: query.search, mode: "insensitive" } },
                          { tags: { has: query.search } },
                      ],
                  }
                : {}),
        } satisfies Prisma.definicao_tarefaWhereInput;
        return this.prisma.instancia_tarefa.findMany({
            where: {
                definicao_tarefa: definitionWhere,
                ...visibleHouseTask(userId, residenceId),
                ...(query.status ? { status: query.status } : { status: { not: "CANCELADA" } }),
                ...(query.assigneeId ? { responsavel_participacao_id: query.assigneeId } : {}),
            },
            include: taskInclude,
            orderBy: [{ prazo_limite: "asc" }, { data_prevista: "asc" }, { id: "asc" }],
        });
    }

    findTask(residenceId: string, taskId: string, userId: string) {
        return this.prisma.instancia_tarefa.findFirst({
            where: {
                id: taskId,
                definicao_tarefa: {
                    casa_id: residenceId,
                    escopo: "CASA",
                },
                ...visibleHouseTask(userId, residenceId),
            },
            include: taskInclude,
        });
    }

    findPersonalTasks(userId: string) {
        return this.prisma.instancia_tarefa.findMany({
            where: personalTaskList(userId),
            include: taskInclude,
            orderBy: [{ prazo_limite: "asc" }, { data_prevista: "asc" }, { id: "asc" }],
        });
    }

    findPersonalTask(userId: string, taskId: string) {
        return this.prisma.instancia_tarefa.findFirst({
            where: {
                id: taskId,
                definicao_tarefa: { escopo: "INDIVIDUAL", casa_id: null, usuario_id: userId },
            },
            include: taskInclude,
        });
    }

    async createPersonal(userId: string, data: CreateTaskDto) {
        const dueAt = dateFromIso(data.dueAt);
        return this.prisma.$transaction(async (transaction) => {
            const definition = await transaction.definicao_tarefa.create({
                data: {
                    escopo: "INDIVIDUAL",
                    usuario_id: userId,
                    titulo: data.title,
                    descricao: data.description ?? null,
                    tags: data.tags ?? [],
                    cor: data.color ?? null,
                    visibilidade: data.visibility ?? "PRIVADA",
                    periodicidade: data.repeats
                        ? (data.periodicity ?? TaskPeriodicity.SEMANAL)
                        : TaskPeriodicity.PERSONALIZADA,
                    regra_recorrencia: recurrenceRule(data.repeats ?? false, data.recurrenceEndAt),
                    tipo_atribuicao: TaskAssignmentType.FIXA,
                    data_inicio: dateOnly(dueAt),
                    data_fim: data.repeats
                        ? data.recurrenceEndAt
                            ? dateOnly(dateFromIso(data.recurrenceEndAt))
                            : null
                        : dateOnly(dueAt),
                },
            });
            const instance = await transaction.instancia_tarefa.create({
                data: {
                    definicao_tarefa_id: definition.id,
                    data_prevista: dateOnly(dueAt),
                    prazo_limite: dueAt,
                    responsavel_usuario_id: userId,
                },
            });
            if (data.reminderMinutesBefore != null) {
                await transaction.lembrete.create({
                    data: {
                        usuario_id: userId,
                        titulo: data.title,
                        lembrar_em: new Date(dueAt.getTime() - data.reminderMinutesBefore * 60_000),
                        instancia_tarefa_id: instance.id,
                    },
                });
            }
            return instance.id;
        });
    }

    async updatePersonal(
        taskId: string,
        existing: NonNullable<Awaited<ReturnType<TasksRepository["findPersonalTask"]>>>,
        data: UpdateTaskDto,
        userId: string
    ) {
        const dueAt = data.dueAt
            ? dateFromIso(data.dueAt)
            : (existing.prazo_limite ?? existing.data_prevista);
        const recurrence = existing.definicao_tarefa.regra_recorrencia as {
            repeats?: boolean;
            endAt?: string | null;
        } | null;
        const repeats = data.repeats ?? recurrence?.repeats ?? false;
        const periodicity = data.periodicity ?? existing.definicao_tarefa.periodicidade;
        const recurrenceEndAt = repeats
            ? data.recurrenceEndAt !== undefined
                ? data.recurrenceEndAt
                : (recurrence?.endAt ?? null)
            : null;
        await this.prisma.$transaction(async (transaction) => {
            await transaction.definicao_tarefa.update({
                where: { id: existing.definicao_tarefa_id },
                data: {
                    ...(data.title !== undefined ? { titulo: data.title } : {}),
                    ...(data.description !== undefined ? { descricao: data.description } : {}),
                    ...(data.tags !== undefined ? { tags: data.tags } : {}),
                    ...(data.color !== undefined ? { cor: data.color } : {}),
                    ...(data.visibility !== undefined ? { visibilidade: data.visibility } : {}),
                    ...(data.repeats !== undefined ||
                    data.periodicity !== undefined ||
                    data.recurrenceEndAt !== undefined ||
                    data.dueAt !== undefined
                        ? {
                              periodicidade: repeats ? periodicity : TaskPeriodicity.PERSONALIZADA,
                              regra_recorrencia: recurrenceRule(repeats, recurrenceEndAt),
                              data_fim: repeats
                                  ? recurrenceEndAt
                                      ? dateOnly(dateFromIso(recurrenceEndAt))
                                      : null
                                  : dateOnly(dueAt),
                          }
                        : {}),
                },
            });
            await transaction.instancia_tarefa.update({
                where: { id: taskId },
                data: {
                    ...(data.dueAt !== undefined
                        ? { data_prevista: dateOnly(dueAt), prazo_limite: dueAt }
                        : {}),
                },
            });
            if (data.reminderMinutesBefore !== undefined || data.dueAt !== undefined) {
                await transaction.lembrete.deleteMany({ where: { instancia_tarefa_id: taskId } });
                if (data.reminderMinutesBefore != null) {
                    await transaction.lembrete.create({
                        data: {
                            usuario_id: userId,
                            titulo: data.title ?? existing.definicao_tarefa.titulo,
                            lembrar_em: new Date(
                                dueAt.getTime() - data.reminderMinutesBefore * 60_000
                            ),
                            instancia_tarefa_id: taskId,
                        },
                    });
                }
            }
        });
    }

    completePersonal(
        taskId: string,
        userId: string,
        completedAt: Date,
        nextDueAt: Date | null,
        reminderMinutesBefore: number | null,
        title: string
    ) {
        return this.prisma.$transaction(async (transaction) => {
            const completed = await transaction.instancia_tarefa.update({
                where: { id: taskId },
                data: { status: "CONCLUIDA", concluida_em: completedAt },
            });
            await transaction.lembrete.deleteMany({ where: { instancia_tarefa_id: taskId } });
            if (nextDueAt) {
                const nextInstance = await transaction.instancia_tarefa.create({
                    data: {
                        definicao_tarefa_id: completed.definicao_tarefa_id,
                        data_prevista: dateOnly(nextDueAt),
                        prazo_limite: nextDueAt,
                        responsavel_usuario_id: userId,
                    },
                });
                if (reminderMinutesBefore !== null) {
                    await transaction.lembrete.create({
                        data: {
                            usuario_id: userId,
                            titulo: title,
                            lembrar_em: new Date(
                                nextDueAt.getTime() - reminderMinutesBefore * 60_000
                            ),
                            instancia_tarefa_id: nextInstance.id,
                        },
                    });
                }
            }
            return completed;
        });
    }

    reopenPersonal(taskId: string, userId: string, status: "PENDENTE" | "ATRASADA") {
        return this.prisma.instancia_tarefa.updateMany({
            where: {
                id: taskId,
                responsavel_usuario_id: userId,
                status: "CONCLUIDA",
                definicao_tarefa: { escopo: "INDIVIDUAL" },
            },
            data: { status, concluida_em: null },
        });
    }

    async removePersonal(userId: string, taskId: string) {
        const task = await this.findPersonalTask(userId, taskId);
        if (!task) return false;
        await this.prisma.$transaction(async (transaction) => {
            await transaction.lembrete.deleteMany({
                where: { instancia_tarefa: { definicao_tarefa_id: task.definicao_tarefa_id } },
            });
            await transaction.instancia_tarefa.updateMany({
                where: { definicao_tarefa_id: task.definicao_tarefa_id },
                data: { status: "CANCELADA" },
            });
        });
        return true;
    }

    async create(
        residenceId: string,
        creatorUserId: string,
        creatorMemberId: string,
        assignee: { id: string; userId: string } | null,
        data: CreateTaskDto
    ) {
        const dueAt = dateFromIso(data.dueAt);
        const repeats = data.repeats ?? false;
        const reminderMinutesBefore = data.reminderMinutesBefore;

        return this.prisma.$transaction(async (transaction) => {
            const definition = await transaction.definicao_tarefa.create({
                data: {
                    escopo: "CASA",
                    casa_id: residenceId,
                    titulo: data.title,
                    descricao: data.description ?? null,
                    tags: data.tags ?? [],
                    cor: data.color ?? null,
                    visibilidade: data.visibility ?? "PUBLICA",
                    periodicidade: repeats
                        ? (data.periodicity ?? TaskPeriodicity.SEMANAL)
                        : TaskPeriodicity.PERSONALIZADA,
                    intervalo_dias: null,
                    regra_recorrencia: recurrenceRule(repeats, data.recurrenceEndAt),
                    tipo_atribuicao: data.assignmentType ?? TaskAssignmentType.FIXA,
                    responsavel_fixo_participacao_id:
                        data.assignmentType === TaskAssignmentType.RODIZIO
                            ? null
                            : (assignee?.id ?? null),
                    data_inicio: dateOnly(dueAt),
                    data_fim: repeats
                        ? data.recurrenceEndAt
                            ? dateOnly(dateFromIso(data.recurrenceEndAt))
                            : null
                        : dateOnly(dueAt),
                },
            });
            if (data.assignmentType === TaskAssignmentType.RODIZIO && data.assigneeIds?.length) {
                await transaction.fila_rodizio.createMany({
                    data: data.assigneeIds.map((memberId, ordem) => ({
                        definicao_tarefa_id: definition.id,
                        participacao_id: memberId,
                        ordem,
                    })),
                });
            }
            const instance = await transaction.instancia_tarefa.create({
                data: {
                    definicao_tarefa_id: definition.id,
                    data_prevista: dateOnly(dueAt),
                    prazo_limite: dueAt,
                    responsavel_participacao_id:
                        data.assignmentType === TaskAssignmentType.RODIZIO
                            ? (data.assigneeIds?.[0] ?? null)
                            : (assignee?.id ?? null),
                    ordem_rodizio: data.assignmentType === TaskAssignmentType.RODIZIO ? 0 : null,
                },
            });

            if (reminderMinutesBefore !== undefined && reminderMinutesBefore !== null) {
                await transaction.lembrete.create({
                    data: {
                        usuario_id: assignee?.userId ?? creatorUserId,
                        titulo: data.title,
                        lembrar_em: new Date(dueAt.getTime() - reminderMinutesBefore * 60_000),
                        instancia_tarefa_id: instance.id,
                    },
                });
            }

            return instance.id;
        });
    }

    async update(
        taskId: string,
        existing: NonNullable<Awaited<ReturnType<TasksRepository["findTask"]>>>,
        data: UpdateTaskDto,
        assignee: { id: string; userId: string } | null | undefined,
        reminderMinutesBefore: number | null | undefined,
        currentUserId: string
    ) {
        const dueAt = data.dueAt
            ? dateFromIso(data.dueAt)
            : (existing.prazo_limite ?? existing.data_prevista);
        const recurrence = existing.definicao_tarefa.regra_recorrencia as {
            repeats?: boolean;
            endAt?: string | null;
        } | null;
        const repeats = data.repeats ?? recurrence?.repeats ?? false;
        const periodicity = data.periodicity ?? existing.definicao_tarefa.periodicidade;
        const recurrenceEndAt = repeats
            ? data.recurrenceEndAt !== undefined
                ? data.recurrenceEndAt
                : (recurrence?.endAt ?? null)
            : null;
        const title = data.title ?? existing.definicao_tarefa.titulo;
        const assignmentType = data.assignmentType ?? existing.definicao_tarefa.tipo_atribuicao;
        const rotationIds = data.assigneeIds;
        const nextAssigneeId =
            assignmentType === TaskAssignmentType.RODIZIO
                ? (rotationIds?.[0] ??
                  existing.definicao_tarefa.fila_rodizio?.[0]?.participacao_id ??
                  null)
                : assignee === undefined
                  ? undefined
                  : (assignee?.id ?? null);

        await this.prisma.$transaction(async (transaction) => {
            await transaction.definicao_tarefa.update({
                where: { id: existing.definicao_tarefa_id },
                data: {
                    ...(data.title !== undefined ? { titulo: data.title } : {}),
                    ...(data.description !== undefined ? { descricao: data.description } : {}),
                    ...(data.tags !== undefined ? { tags: data.tags } : {}),
                    ...(data.color !== undefined ? { cor: data.color } : {}),
                    ...(data.visibility !== undefined ? { visibilidade: data.visibility } : {}),
                    ...(data.assignmentType !== undefined
                        ? {
                              tipo_atribuicao: data.assignmentType,
                              responsavel_fixo_participacao_id:
                                  data.assignmentType === TaskAssignmentType.FIXA
                                      ? (nextAssigneeId ?? null)
                                      : null,
                          }
                        : {}),
                    ...(data.repeats !== undefined ||
                    data.periodicity !== undefined ||
                    data.recurrenceEndAt !== undefined ||
                    data.dueAt !== undefined
                        ? {
                              periodicidade: repeats ? periodicity : TaskPeriodicity.PERSONALIZADA,
                              intervalo_dias: null,
                              regra_recorrencia: recurrenceRule(repeats, recurrenceEndAt),
                              data_fim: repeats
                                  ? recurrenceEndAt
                                      ? dateOnly(dateFromIso(recurrenceEndAt))
                                      : null
                                  : dateOnly(dueAt),
                          }
                        : {}),
                    ...(data.dueAt !== undefined && !repeats
                        ? { data_inicio: dateOnly(dueAt), data_fim: dateOnly(dueAt) }
                        : {}),
                    ...(assignee !== undefined && assignmentType === TaskAssignmentType.FIXA
                        ? { responsavel_fixo_participacao_id: assignee?.id ?? null }
                        : {}),
                },
            });
            if (rotationIds !== undefined) {
                await transaction.fila_rodizio.deleteMany({
                    where: { definicao_tarefa_id: existing.definicao_tarefa_id },
                });
                if (assignmentType === TaskAssignmentType.RODIZIO) {
                    await transaction.fila_rodizio.createMany({
                        data: rotationIds.map((memberId, ordem) => ({
                            definicao_tarefa_id: existing.definicao_tarefa_id,
                            participacao_id: memberId,
                            ordem,
                        })),
                    });
                }
            }
            await transaction.instancia_tarefa.update({
                where: { id: taskId },
                data: {
                    ...(data.dueAt !== undefined
                        ? { data_prevista: dateOnly(dueAt), prazo_limite: dueAt }
                        : {}),
                    ...(assignee !== undefined ||
                    rotationIds !== undefined ||
                    data.assignmentType !== undefined
                        ? {
                              responsavel_participacao_id: nextAssigneeId,
                              ordem_rodizio:
                                  assignmentType === TaskAssignmentType.RODIZIO ? 0 : null,
                          }
                        : {}),
                },
            });

            if (
                data.reminderMinutesBefore !== undefined ||
                data.dueAt !== undefined ||
                assignee !== undefined ||
                rotationIds !== undefined ||
                data.assignmentType !== undefined
            ) {
                await transaction.lembrete.deleteMany({ where: { instancia_tarefa_id: taskId } });
                if (reminderMinutesBefore !== null && reminderMinutesBefore !== undefined) {
                    await transaction.lembrete.create({
                        data: {
                            usuario_id:
                                (assignmentType === TaskAssignmentType.RODIZIO
                                    ? rotationIds?.[0]
                                        ? await transaction.participacao
                                              .findUnique({
                                                  where: { id: rotationIds[0] },
                                                  select: { usuario_id: true },
                                              })
                                              .then((member) => member?.usuario_id)
                                        : undefined
                                    : assignee?.userId) ??
                                existing
                                    .participacao_instancia_tarefa_responsavel_participacao_idToparticipacao
                                    ?.usuario.id ??
                                currentUserId,
                            titulo: title,
                            lembrar_em: new Date(dueAt.getTime() - reminderMinutesBefore * 60_000),
                            instancia_tarefa_id: taskId,
                        },
                    });
                }
            }
        });
    }

    complete(taskId: string, memberId: string, plan: TaskCompletionPlan) {
        return this.prisma.$transaction(async (transaction) => {
            const completed = await transaction.instancia_tarefa.update({
                where: { id: taskId },
                data: {
                    status: "CONCLUIDA",
                    concluida_em: plan.completedAt,
                    concluida_por_participacao_id: memberId,
                },
            });
            await transaction.lembrete.deleteMany({
                where: { instancia_tarefa_id: taskId },
            });

            if (plan.nextOccurrence) {
                const { dueAt, assigneeId, rotationOrder, reminder } = plan.nextOccurrence;
                const nextInstance = await transaction.instancia_tarefa.create({
                    data: {
                        definicao_tarefa_id: completed.definicao_tarefa_id,
                        data_prevista: dateOnly(dueAt),
                        prazo_limite: dueAt,
                        responsavel_participacao_id: assigneeId,
                        ordem_rodizio: rotationOrder,
                    },
                });
                if (reminder) {
                    await transaction.lembrete.create({
                        data: {
                            usuario_id: reminder.userId,
                            titulo: reminder.title,
                            lembrar_em: new Date(dueAt.getTime() - reminder.minutesBefore * 60_000),
                            instancia_tarefa_id: nextInstance.id,
                        },
                    });
                }
            }
            return completed;
        });
    }

    reopen(taskId: string, status: "PENDENTE" | "ATRASADA") {
        return this.prisma.instancia_tarefa.updateMany({
            where: { id: taskId, status: "CONCLUIDA" },
            data: {
                status,
                concluida_em: null,
                concluida_por_participacao_id: null,
            },
        });
    }

    async remove(definitionId: string) {
        await this.prisma.$transaction(async (transaction) => {
            await transaction.lembrete.deleteMany({
                where: { instancia_tarefa: { definicao_tarefa_id: definitionId } },
            });
            await transaction.instancia_tarefa.updateMany({
                where: { definicao_tarefa_id: definitionId },
                data: { status: "CANCELADA" },
            });
        });
    }
}

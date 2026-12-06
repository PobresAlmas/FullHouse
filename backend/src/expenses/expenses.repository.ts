import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { CreateExpenseDto, ExpensePaymentStatus } from "./dto/create-expense.dto.js";
import { UpdateExpenseDto } from "./dto/update-expense.dto.js";
import { CreateExpenseSubgroupDto } from "./dto/create-expense-subgroup.dto.js";
import { ExpenseRecurrenceRepository } from "./expense-recurrence.repository.js";
import { ExpenseHouseRepository } from "./expense-house.repository.js";
import { nextExpenseOccurrence } from "./expense-recurrence-calendar.js";
import { resolveSplits, splitAmountInCents } from "./expense-splits.js";

export { resolveSplits } from "./expense-splits.js";

type PersonalExpenseView = {
    id: string;
    description: string;
    amount: string;
    totalAmount: string;
    date: string | null;
    homeId: string | null;
    homeName: string | null | undefined;
    subgroup: { id: string; nome: string } | null;
    sourceLabel: string;
    canEdit: boolean;
    scope: "HOME" | "PERSONAL";
    paidBy: string | null;
    paidAt: string | null;
    paymentStatus: "PAID" | "PENDING";
    proofs: { id: string; url: string; type: "IMAGEM" | "PDF" }[];
    recurrence: {
        id: string;
        description?: string;
        amount?: string;
        allocationStrategy: "IGUALITARIO" | "PERSONALIZADO" | "PERCENTUAL";
        allocations: unknown;
        frequency: "WEEKLY" | "MONTHLY" | "YEARLY";
        startDate: string;
        endDate: string | null;
        occurrenceDate: string | null;
        status: "ACTIVE" | "ENDED" | "BLOCKED";
        manuallyEnded: boolean;
        canManage: boolean;
        blockedReason?: string | null;
    } | null;
};

const recurrenceSelect = {
    id: true,
    descricao: true,
    valor_total: true,
    estrategia_rateio: true,
    rateio_personalizado: true,
    frequencia: true,
    data_inicio: true,
    data_fim: true,
    proxima_data: true,
    encerrada_manualmente: true,
    bloqueada_em: true,
    motivo_bloqueio: true,
} as const;

function mapRecurrenceView(
    recurrence: {
        id: string;
        descricao: string;
        valor_total: { toFixed: (digits: number) => string };
        estrategia_rateio: "IGUALITARIO" | "PERSONALIZADO" | "PERCENTUAL";
        rateio_personalizado: unknown;
        frequencia: "WEEKLY" | "MONTHLY" | "YEARLY";
        data_inicio: Date;
        data_fim: Date | null;
        proxima_data: Date;
        encerrada_manualmente: boolean;
        bloqueada_em: Date | null;
        motivo_bloqueio: string | null;
    } | null,
    occurrenceDate: Date | null,
    canManage: boolean
) {
    if (!recurrence) return null;
    const endDate = recurrence.data_fim?.toISOString().slice(0, 10) ?? null;
    const cursor = recurrence.proxima_data.toISOString().slice(0, 10);
    const status = recurrence.encerrada_manualmente
        ? "ENDED"
        : recurrence.bloqueada_em
          ? "BLOCKED"
          : endDate && cursor > endDate
            ? "ENDED"
            : "ACTIVE";
    return {
        id: recurrence.id,
        allocationStrategy: recurrence.estrategia_rateio,
        allocations: canManage ? recurrence.rateio_personalizado : null,
        ...(canManage
            ? {
                  description: recurrence.descricao,
                  amount: recurrence.valor_total.toFixed(2),
              }
            : {}),
        frequency: recurrence.frequencia,
        startDate: recurrence.data_inicio.toISOString().slice(0, 10),
        endDate,
        occurrenceDate: occurrenceDate?.toISOString().slice(0, 10) ?? null,
        status,
        manuallyEnded: recurrence.encerrada_manualmente,
        canManage,
        ...(canManage && recurrence.bloqueada_em
            ? { blockedReason: recurrence.motivo_bloqueio }
            : {}),
    } as const;
}

@Injectable()
export class ExpensesRepository {
    private readonly recurrences: ExpenseRecurrenceRepository;
    private readonly house: ExpenseHouseRepository;

    constructor(private readonly prisma: PrismaService) {
        this.recurrences = new ExpenseRecurrenceRepository(prisma);
        this.house = new ExpenseHouseRepository(prisma);
    }

    findAvailableHomes(userId: string) {
        return this.house.findAvailableHomes(userId);
    }

    findActiveHomeMembers(homeId: string) {
        return this.house.findActiveHomeMembers(homeId);
    }

    hasParticipationInHome(homeId: string, participationId: string) {
        return this.house.hasParticipationInHome(homeId, participationId);
    }

    hasVisibleSubgroup(homeId: string, subgroupId: string, userId: string) {
        return this.house.hasVisibleSubgroup(homeId, subgroupId, userId);
    }

    findInsightsExpenses(
        homeId: string,
        userId: string,
        from: string,
        to: string,
        subgroupId?: string
    ) {
        return this.house.findInsightsExpenses(homeId, userId, from, to, subgroupId);
    }

    createSubgroup(data: CreateExpenseSubgroupDto, creatorParticipationId: string) {
        return this.house.createSubgroup(data, creatorParticipationId);
    }

    updateSubgroup(id: string, userId: string, data: CreateExpenseSubgroupDto) {
        return this.house.updateSubgroup(id, userId, data);
    }

    deleteSubgroup(id: string, userId: string) {
        return this.house.deleteSubgroup(id, userId);
    }

    findHomeForUser(homeId: string, userId: string) {
        return this.house.findHomeForUser(homeId, userId);
    }

    findAvailableSubgroups(userId: string) {
        return this.house.findAvailableSubgroups(userId);
    }

    findAllSubgroupsForUser(userId: string) {
        return this.house.findAllSubgroupsForUser(userId);
    }

    findSubgroupForUser(subgroupId: string, userId: string) {
        return this.house.findSubgroupForUser(subgroupId, userId);
    }

    create(
        data: CreateExpenseDto,
        casaId: string,
        paidByParticipationId: string,
        creatorUserId: string
    ) {
        const paid = data.paymentStatus === ExpensePaymentStatus.PAID;
        const subgroupId = data.subgroupId ?? null;
        const expenseData = {
            escopo: "CASA",
            casa_id: casaId,
            criado_por_usuario_id: creatorUserId,
            subgrupo_id: subgroupId,
            descricao: data.description.trim(),
            valor_total: new Prisma.Decimal(data.amount.replace(",", ".")),
            tipo: "VARIAVEL",
            estrategia_rateio: data.allocations ? "PERSONALIZADO" : "IGUALITARIO",
            data_vencimento: new Date(`${data.date}T00:00:00.000Z`),
            status: paid ? "QUITADA" : "ABERTA",
            quitada_em: paid
                ? data.paymentDate
                    ? new Date(`${data.paymentDate}T00:00:00.000Z`)
                    : new Date()
                : null,
            pago_por_participacao_id: paid ? paidByParticipationId : null,
        } satisfies Prisma.despesaUncheckedCreateInput;
        const include = {
            subgrupo: { select: { id: true, nome: true } },
            casa: { select: { nome: true } },
            recorrencia: { select: recurrenceSelect },
            participacao: {
                select: { usuario: { select: { nome: true, apelido: true } } },
            },
            rateio_despesa: {
                select: {
                    participacao_id: true,
                    valor_devido: true,
                    participacao: {
                        select: { usuario: { select: { nome: true, apelido: true } } },
                    },
                },
            },
            comprovante_pagamento: {
                select: { id: true, arquivo_url: true, tipo_arquivo: true },
            },
        } as const;

        return this.prisma.$transaction(async (transaction) => {
            const participationIds = subgroupId
                ? (
                      await transaction.subgrupo.findFirst({
                          where: { id: subgroupId, casa_id: casaId, excluido_em: null },
                          select: {
                              membro_subgrupo: {
                                  where: { saiu_em: null, participacao: { data_saida: null } },
                                  select: { participacao_id: true },
                              },
                          },
                      })
                  )?.membro_subgrupo.map((member) => member.participacao_id)
                : (
                      await transaction.participacao.findMany({
                          where: { casa_id: casaId, data_saida: null },
                          select: { id: true },
                          orderBy: { id: "asc" },
                      })
                  ).map((member) => member.id);
            if (!participationIds)
                throw new NotFoundException("O subgrupo não está disponível nesta residência.");
            if (participationIds.length === 0) {
                throw new BadRequestException("Não há moradores ativos para dividir a despesa.");
            }

            if (data.allocations && !subgroupId) {
                throw new BadRequestException(
                    "A divisão personalizada só está disponível em subgrupos."
                );
            }
            const recurrence = data.recurrence
                ? await transaction.recorrencia_despesa.create({
                      data: {
                          escopo: "CASA",
                          casa_id: casaId,
                          usuario_id: null,
                          criado_por_usuario_id: creatorUserId,
                          responsavel_usuario_id: creatorUserId,
                          subgrupo_id: subgroupId,
                          descricao: data.description.trim(),
                          valor_total: new Prisma.Decimal(data.amount.replace(",", ".")),
                          estrategia_rateio: data.allocations ? "PERSONALIZADO" : "IGUALITARIO",
                          rateio_personalizado: data.allocations
                              ? (data.allocations as unknown as Prisma.InputJsonValue)
                              : Prisma.JsonNull,
                          frequencia: data.recurrence.frequency,
                          data_inicio: new Date(`${data.date}T00:00:00.000Z`),
                          data_fim: data.recurrence.endDate
                              ? new Date(`${data.recurrence.endDate}T00:00:00.000Z`)
                              : null,
                          proxima_data: new Date(
                              `${nextExpenseOccurrence(data.date, data.recurrence.frequency, 1)}T00:00:00.000Z`
                          ),
                      },
                  })
                : null;
            const expense = await transaction.despesa.create({
                data: {
                    ...expenseData,
                    ...(recurrence
                        ? {
                              recorrencia_id: recurrence.id,
                              data_ocorrencia_original: new Date(`${data.date}T00:00:00.000Z`),
                          }
                        : {}),
                },
            });
            const splits = resolveSplits(data.amount, participationIds, data.allocations);
            await transaction.rateio_despesa.createMany({
                data: splits.map(({ participationId, value }) => ({
                    despesa_id: expense.id,
                    participacao_id: participationId,
                    valor_devido: new Prisma.Decimal(value),
                })),
            });
            return transaction.despesa.findUniqueOrThrow({ where: { id: expense.id }, include });
        });
    }

    createPersonal(data: CreateExpenseDto, userId: string) {
        const paid = data.paymentStatus === ExpensePaymentStatus.PAID;
        const dueDate = new Date(`${data.date}T00:00:00.000Z`);
        return this.prisma.$transaction(async (transaction) => {
            const recurrence = data.recurrence
                ? await transaction.recorrencia_despesa.create({
                      data: {
                          escopo: "INDIVIDUAL",
                          casa_id: null,
                          usuario_id: userId,
                          criado_por_usuario_id: userId,
                          responsavel_usuario_id: userId,
                          subgrupo_id: null,
                          descricao: data.description.trim(),
                          valor_total: new Prisma.Decimal(data.amount.replace(",", ".")),
                          estrategia_rateio: "IGUALITARIO",
                          frequencia: data.recurrence.frequency,
                          data_inicio: dueDate,
                          data_fim: data.recurrence.endDate
                              ? new Date(`${data.recurrence.endDate}T00:00:00.000Z`)
                              : null,
                          proxima_data: new Date(
                              `${nextExpenseOccurrence(data.date, data.recurrence.frequency, 1)}T00:00:00.000Z`
                          ),
                      },
                  })
                : null;
            return transaction.despesa.create({
                data: {
                    escopo: "INDIVIDUAL",
                    casa_id: null,
                    usuario_id: userId,
                    criado_por_usuario_id: userId,
                    subgrupo_id: null,
                    descricao: data.description.trim(),
                    valor_total: new Prisma.Decimal(data.amount.replace(",", ".")),
                    tipo: "VARIAVEL",
                    estrategia_rateio: "IGUALITARIO",
                    data_vencimento: dueDate,
                    status: paid ? "QUITADA" : "ABERTA",
                    quitada_em: paid
                        ? data.paymentDate
                            ? new Date(`${data.paymentDate}T00:00:00.000Z`)
                            : new Date()
                        : null,
                    pago_por_participacao_id: null,
                    ...(recurrence
                        ? {
                              recorrencia_id: recurrence.id,
                              data_ocorrencia_original: dueDate,
                          }
                        : {}),
                },
                include: {
                    subgrupo: { select: { id: true, nome: true } },
                    casa: { select: { nome: true } },
                    recorrencia: { select: recurrenceSelect },
                    participacao: {
                        select: { usuario: { select: { nome: true, apelido: true } } },
                    },
                    comprovante_pagamento: {
                        select: { id: true, arquivo_url: true, tipo_arquivo: true },
                    },
                },
            });
        });
    }

    updatePersonal(id: string, data: UpdateExpenseDto, paidAt: Date | null) {
        const paid = data.paymentStatus === ExpensePaymentStatus.PAID;
        return this.prisma.despesa.update({
            where: { id },
            data: {
                descricao: data.description.trim(),
                valor_total: new Prisma.Decimal(data.amount.replace(",", ".")),
                data_vencimento: new Date(`${data.date}T00:00:00.000Z`),
                status: paid ? "QUITADA" : "ABERTA",
                quitada_em: paid ? paidAt : null,
                pago_por_participacao_id: null,
            },
            include: {
                subgrupo: { select: { id: true, nome: true } },
                casa: { select: { nome: true } },
                recorrencia: { select: recurrenceSelect },
                participacao: {
                    select: { usuario: { select: { nome: true, apelido: true } } },
                },
            },
        });
    }

    findExpenseRecurrence(id: string) {
        return this.recurrences.findExpenseRecurrence(id);
    }

    hasActiveHomeMember(homeId: string, userId: string) {
        return this.recurrences.hasActiveHomeMember(homeId, userId);
    }

    updateExpenseRecurrence(
        id: string,
        data: {
            description?: string;
            amount?: string;
            endDate?: string | null;
            allocations?: { participationId: string; amount: string }[] | null;
            assumeResponsibility?: boolean;
        },
        userId: string
    ) {
        return this.recurrences.updateExpenseRecurrence(id, data, userId);
    }

    endExpenseRecurrence(id: string) {
        return this.recurrences.endExpenseRecurrence(id);
    }

    generateDueExpenseRecurrences(throughDate: string, batchSize = 100) {
        return this.recurrences.generateDueExpenseRecurrences(throughDate, batchSize);
    }

    findEditableExpense(id: string, userId: string) {
        return this.prisma.despesa.findFirst({
            where: {
                id,
                status: { not: "CANCELADA" },
                OR: [
                    {
                        escopo: "INDIVIDUAL",
                        usuario_id: userId,
                    },
                    {
                        escopo: "CASA",
                        casa: {
                            is: {
                                excluido_em: null,
                                participacao: { some: { usuario_id: userId, data_saida: null } },
                            },
                        },
                    },
                ],
            },
            select: {
                id: true,
                escopo: true,
                casa_id: true,
                usuario_id: true,
                criado_por_usuario_id: true,
                subgrupo_id: true,
                status: true,
                descricao: true,
                quitada_em: true,
                pago_por_participacao_id: true,
            },
        });
    }

    setPersonalPaymentStatus(id: string, userId: string, paid: boolean) {
        return this.prisma.$transaction(async (transaction) => {
            const expense = await transaction.despesa.findFirst({
                where: {
                    id,
                    status: { not: "CANCELADA" },
                    OR: [
                        { escopo: "INDIVIDUAL", usuario_id: userId },
                        {
                            escopo: "CASA",
                            casa: {
                                is: {
                                    excluido_em: null,
                                    participacao: {
                                        some: { usuario_id: userId, data_saida: null },
                                    },
                                },
                            },
                        },
                    ],
                },
                select: {
                    id: true,
                    escopo: true,
                    usuario_id: true,
                    casa_id: true,
                    subgrupo_id: true,
                    valor_total: true,
                },
            });
            if (!expense) throw new NotFoundException("A despesa não está disponível.");

            if (expense.escopo === "INDIVIDUAL") {
                const updated = await transaction.despesa.update({
                    where: { id },
                    data: {
                        status: paid ? "QUITADA" : "ABERTA",
                        quitada_em: paid ? new Date() : null,
                    },
                    select: { status: true, quitada_em: true },
                });
                return {
                    id,
                    paymentStatus: updated.status === "QUITADA" ? "PAID" : "PENDING",
                    paidAt: updated.quitada_em?.toISOString() ?? null,
                };
            }

            if (!expense.casa_id) throw new NotFoundException("A despesa não está disponível.");
            const activeMembership = await transaction.participacao.findFirst({
                where: {
                    casa_id: expense.casa_id,
                    usuario_id: userId,
                    data_saida: null,
                },
                select: { id: true },
            });
            if (!activeMembership) throw new NotFoundException("A despesa não está disponível.");

            const participantIds = expense.subgrupo_id
                ? ((
                      await transaction.subgrupo.findFirst({
                          where: { id: expense.subgrupo_id, casa_id: expense.casa_id },
                          select: {
                              membro_subgrupo: {
                                  where: { saiu_em: null, participacao: { data_saida: null } },
                                  select: { participacao_id: true },
                              },
                          },
                      })
                  )?.membro_subgrupo.map((member) => member.participacao_id) ?? [])
                : (
                      await transaction.participacao.findMany({
                          where: { casa_id: expense.casa_id, data_saida: null },
                          select: { id: true },
                          orderBy: { id: "asc" },
                      })
                  ).map((member) => member.id);
            if (!participantIds.includes(activeMembership.id)) {
                throw new NotFoundException("A despesa não está disponível.");
            }

            const allocations = splitAmountInCents(expense.valor_total.toString(), participantIds);
            await transaction.rateio_despesa.createMany({
                data: allocations.map(({ participationId, value }) => ({
                    despesa_id: id,
                    participacao_id: participationId,
                    valor_devido: new Prisma.Decimal(value),
                })),
                skipDuplicates: true,
            });
            const allocation = await transaction.rateio_despesa.findUnique({
                where: {
                    despesa_id_participacao_id: {
                        despesa_id: id,
                        participacao_id: activeMembership.id,
                    },
                },
                select: { pago_em: true },
            });
            const paidAt = paid ? (allocation?.pago_em ?? new Date()) : null;
            const updated = await transaction.rateio_despesa.update({
                where: {
                    despesa_id_participacao_id: {
                        despesa_id: id,
                        participacao_id: activeMembership.id,
                    },
                },
                data: { pago: paid, pago_em: paidAt },
                select: { pago: true, pago_em: true },
            });
            return {
                id,
                paymentStatus: updated.pago ? "PAID" : "PENDING",
                paidAt: updated.pago_em?.toISOString() ?? null,
            };
        });
    }

    async setExpenseReminder(
        expenseId: string,
        userId: string,
        description: string,
        remindAt: string,
        message: string | undefined,
        enabled: boolean
    ) {
        return this.prisma.$transaction(async (transaction) => {
            await transaction.lembrete.deleteMany({
                where: { despesa_id: expenseId, usuario_id: userId },
            });
            if (!enabled) return null;

            const title = message?.trim() || description;
            const reminder = await transaction.lembrete.create({
                data: {
                    usuario_id: userId,
                    despesa_id: expenseId,
                    titulo: title,
                    lembrar_em: new Date(remindAt),
                },
                select: { id: true, titulo: true, lembrar_em: true },
            });
            return {
                id: reminder.id,
                message: reminder.titulo === description ? "" : reminder.titulo,
                remindAt: reminder.lembrar_em.toISOString(),
                enabled: true,
            };
        });
    }

    async deleteExpenseReminder(expenseId: string, userId: string) {
        await this.prisma.lembrete.deleteMany({
            where: { despesa_id: expenseId, usuario_id: userId },
        });
        return { deleted: true };
    }

    createExpenseProof(
        expenseId: string,
        userId: string,
        participationId: string | null,
        url: string,
        type: "IMAGEM" | "PDF"
    ) {
        return this.prisma.comprovante_pagamento.create({
            data: {
                despesa_id: expenseId,
                enviado_por_usuario_id: userId,
                enviado_por_participacao_id: participationId,
                arquivo_url: url,
                tipo_arquivo: type,
            },
            select: { id: true, arquivo_url: true, tipo_arquivo: true },
        });
    }

    update(
        id: string,
        data: UpdateExpenseDto,
        casaId: string,
        paidByParticipationId: string | null,
        paidAt: Date | null
    ) {
        const paid = data.paymentStatus === ExpensePaymentStatus.PAID;
        return this.prisma.$transaction(async (transaction) => {
            const existing = await transaction.despesa.findUnique({
                where: { id },
                select: {
                    subgrupo_id: true,
                    valor_total: true,
                    rateio_despesa: { select: { participacao_id: true, pago: true } },
                },
            });
            if (!existing) throw new NotFoundException("A despesa não está disponível.");

            const subgroupId = data.subgroupId ?? null;
            const amount = new Prisma.Decimal(data.amount.replace(",", "."));
            const associationChanged = existing.subgrupo_id !== subgroupId;
            const amountChanged = !new Prisma.Decimal(existing.valor_total).equals(amount);
            const reconcileSplits =
                associationChanged || amountChanged || data.allocations !== undefined;
            if (reconcileSplits && existing.rateio_despesa.some((split) => split.pago)) {
                throw new BadRequestException(
                    "Não é possível alterar o valor ou a divisão: já existem parcelas pagas."
                );
            }

            if (data.allocations && !subgroupId) {
                throw new BadRequestException(
                    "A divisão personalizada só está disponível em subgrupos."
                );
            }

            await transaction.despesa.update({
                where: { id },
                data: {
                    casa_id: casaId,
                    subgrupo_id: subgroupId,
                    descricao: data.description.trim(),
                    valor_total: amount,
                    estrategia_rateio: data.allocations ? "PERSONALIZADO" : "IGUALITARIO",
                    data_vencimento: new Date(`${data.date}T00:00:00.000Z`),
                    status: paid ? "QUITADA" : "ABERTA",
                    quitada_em: paidAt,
                    pago_por_participacao_id: paidByParticipationId,
                },
                include: {
                    subgrupo: { select: { id: true, nome: true } },
                    casa: { select: { nome: true } },
                    recorrencia: { select: recurrenceSelect },
                    participacao: {
                        select: { usuario: { select: { nome: true, apelido: true } } },
                    },
                    rateio_despesa: {
                        select: {
                            participacao_id: true,
                            valor_devido: true,
                            participacao: {
                                select: { usuario: { select: { nome: true, apelido: true } } },
                            },
                        },
                    },
                    comprovante_pagamento: {
                        select: { id: true, arquivo_url: true, tipo_arquivo: true },
                    },
                },
            });

            if (reconcileSplits) {
                await transaction.rateio_despesa.deleteMany({ where: { despesa_id: id } });
                const participationIds = subgroupId
                    ? (
                          await transaction.subgrupo.findFirst({
                              where: { id: subgroupId, casa_id: casaId, excluido_em: null },
                              select: {
                                  membro_subgrupo: {
                                      where: {
                                          saiu_em: null,
                                          participacao: { data_saida: null },
                                      },
                                      select: { participacao_id: true },
                                  },
                              },
                          })
                      )?.membro_subgrupo.map((member) => member.participacao_id)
                    : (
                          await transaction.participacao.findMany({
                              where: { casa_id: casaId, data_saida: null },
                              select: { id: true },
                              orderBy: { id: "asc" },
                          })
                      ).map((member) => member.id);
                if (!participationIds) {
                    throw new NotFoundException("O subgrupo não está disponível nesta residência.");
                }
                if (participationIds.length === 0) {
                    throw new BadRequestException(
                        "Não há moradores ativos para dividir a despesa."
                    );
                }
                const splits = resolveSplits(data.amount, participationIds, data.allocations);
                await transaction.rateio_despesa.createMany({
                    data: splits.map(({ participationId, value }) => ({
                        despesa_id: id,
                        participacao_id: participationId,
                        valor_devido: new Prisma.Decimal(value),
                    })),
                });
            }
            return transaction.despesa.findUniqueOrThrow({
                where: { id },
                include: {
                    subgrupo: { select: { id: true, nome: true } },
                    casa: { select: { nome: true } },
                    recorrencia: { select: recurrenceSelect },
                    participacao: {
                        select: { usuario: { select: { nome: true, apelido: true } } },
                    },
                    rateio_despesa: {
                        select: {
                            participacao_id: true,
                            valor_devido: true,
                            participacao: {
                                select: { usuario: { select: { nome: true, apelido: true } } },
                            },
                        },
                    },
                    comprovante_pagamento: {
                        select: { id: true, arquivo_url: true, tipo_arquivo: true },
                    },
                },
            });
        });
    }

    softDelete(id: string) {
        return this.prisma.despesa.update({
            where: { id },
            data: { status: "CANCELADA" },
        });
    }

    findForUser(userId: string, paymentStatus?: "PENDING" | "PAID") {
        return this.prisma.despesa.findMany({
            where: {
                casa: {
                    is: {
                        excluido_em: null,
                        participacao: { some: { usuario_id: userId, data_saida: null } },
                    },
                },
                OR: [
                    { subgrupo_id: null },
                    {
                        subgrupo: {
                            is: {
                                excluido_em: null,
                                OR: [
                                    {
                                        membro_subgrupo: {
                                            some: {
                                                saiu_em: null,
                                                participacao: {
                                                    usuario_id: userId,
                                                    data_saida: null,
                                                },
                                            },
                                        },
                                    },
                                    { participacao: { usuario_id: userId, data_saida: null } },
                                ],
                            },
                        },
                    },
                ],
                status: paymentStatus
                    ? paymentStatus === "PAID"
                        ? "QUITADA"
                        : "ABERTA"
                    : { not: "CANCELADA" },
            },
            select: {
                id: true,
                descricao: true,
                valor_total: true,
                data_vencimento: true,
                status: true,
                estrategia_rateio: true,
                quitada_em: true,
                casa_id: true,
                criado_por_usuario_id: true,
                data_ocorrencia_original: true,
                recorrencia: { select: recurrenceSelect },
                casa: {
                    select: {
                        nome: true,
                        participacao: {
                            where: { usuario_id: userId, data_saida: null },
                            select: { papel: true },
                            take: 1,
                        },
                    },
                },
                subgrupo: { select: { id: true, nome: true } },
                participacao: {
                    select: { usuario: { select: { nome: true, apelido: true } } },
                },
                rateio_despesa: {
                    select: {
                        participacao_id: true,
                        valor_devido: true,
                        participacao: {
                            select: { usuario: { select: { nome: true, apelido: true } } },
                        },
                    },
                },
                lembrete: {
                    where: { usuario_id: userId },
                    orderBy: { lembrar_em: "asc" },
                    take: 1,
                    select: { id: true, titulo: true, lembrar_em: true },
                },
                comprovante_pagamento: {
                    select: { id: true, arquivo_url: true, tipo_arquivo: true },
                    orderBy: { id: "asc" },
                },
            },
            orderBy: [{ data_vencimento: "desc" }, { id: "desc" }],
        });
    }

    async findPersonalForUser(userId: string) {
        const expenses = await this.prisma.despesa.findMany({
            where: {
                status: { not: "CANCELADA" },
                OR: [
                    { escopo: "INDIVIDUAL", usuario_id: userId },
                    {
                        escopo: "CASA",
                        casa: {
                            is: {
                                excluido_em: null,
                                participacao: { some: { usuario_id: userId, data_saida: null } },
                            },
                        },
                    },
                ],
            },
            select: {
                id: true,
                escopo: true,
                usuario_id: true,
                criado_por_usuario_id: true,
                casa_id: true,
                descricao: true,
                valor_total: true,
                data_vencimento: true,
                data_ocorrencia_original: true,
                status: true,
                estrategia_rateio: true,
                quitada_em: true,
                recorrencia: { select: recurrenceSelect },
                lembrete: {
                    where: { usuario_id: userId },
                    orderBy: { lembrar_em: "asc" },
                    take: 1,
                    select: { id: true, titulo: true, lembrar_em: true },
                },
                comprovante_pagamento: {
                    select: { id: true, arquivo_url: true, tipo_arquivo: true },
                    orderBy: { id: "asc" },
                },
                casa: {
                    select: {
                        nome: true,
                        participacao: {
                            where: { data_saida: null },
                            select: { id: true, usuario_id: true, papel: true },
                        },
                    },
                },
                subgrupo: {
                    select: {
                        id: true,
                        nome: true,
                        membro_subgrupo: {
                            where: { saiu_em: null, participacao: { data_saida: null } },
                            select: {
                                participacao_id: true,
                                participacao: { select: { usuario_id: true } },
                            },
                        },
                    },
                },
                rateio_despesa: {
                    select: {
                        id: true,
                        participacao_id: true,
                        valor_devido: true,
                        pago: true,
                        pago_em: true,
                        participacao: { select: { usuario_id: true } },
                    },
                },
            },
            orderBy: [{ data_vencimento: "desc" }, { id: "desc" }],
        });

        return expenses.flatMap<PersonalExpenseView>((expense) => {
            if (expense.escopo === "INDIVIDUAL") {
                return [
                    {
                        id: expense.id,
                        description: expense.descricao,
                        amount: expense.valor_total.toFixed(2),
                        totalAmount: expense.valor_total.toFixed(2),
                        date: expense.data_vencimento?.toISOString().slice(0, 10) ?? null,
                        homeId: null,
                        homeName: null,
                        subgroup: null,
                        sourceLabel: "Individual",
                        canEdit: true,
                        scope: "PERSONAL",
                        paidBy: null,
                        paidAt: expense.quitada_em?.toISOString() ?? null,
                        paymentStatus: expense.status === "QUITADA" ? "PAID" : "PENDING",
                        recurrence: mapRecurrenceView(
                            expense.recorrencia,
                            expense.data_ocorrencia_original,
                            expense.escopo === "INDIVIDUAL" ||
                                expense.criado_por_usuario_id === userId ||
                                ["LIDER", "ADMINISTRADOR"].includes(
                                    expense.casa?.participacao.find(
                                        (member) => member.usuario_id === userId
                                    )?.papel ?? ""
                                )
                        ),
                        proofs: expense.comprovante_pagamento.map((proof) => ({
                            id: proof.id,
                            url: proof.arquivo_url,
                            type: proof.tipo_arquivo,
                        })),
                        reminder: expense.lembrete[0]
                            ? {
                                  id: expense.lembrete[0].id,
                                  message:
                                      expense.lembrete[0].titulo === expense.descricao
                                          ? ""
                                          : expense.lembrete[0].titulo,
                                  remindAt: expense.lembrete[0].lembrar_em.toISOString(),
                              }
                            : null,
                    },
                ];
            }

            const participationIds = expense.subgrupo
                ? expense.subgrupo.membro_subgrupo.map((member) => member.participacao_id)
                : (expense.casa?.participacao.map((member) => member.id) ?? []);
            const userParticipationId = expense.subgrupo
                ? expense.subgrupo.membro_subgrupo.find(
                      (member) => member.participacao.usuario_id === userId
                  )?.participacao_id
                : expense.casa?.participacao.find((member) => member.usuario_id === userId)?.id;
            if (!userParticipationId) return [];

            const currentParticipation = expense.rateio_despesa.find(
                (split) => split.participacao_id === userParticipationId
            );
            // Legacy home expenses without allocations are displayed using an equal split.
            const amount = currentParticipation
                ? currentParticipation.valor_devido.toFixed(2)
                : splitAmountInCents(expense.valor_total.toFixed(2), participationIds).find(
                      (split) => split.participationId === userParticipationId
                  )?.value;
            if (!amount) return [];

            return [
                {
                    id: expense.id,
                    description: expense.descricao,
                    amount,
                    totalAmount: expense.valor_total.toFixed(2),
                    date: expense.data_vencimento?.toISOString().slice(0, 10) ?? null,
                    homeId: expense.casa_id,
                    homeName: expense.casa?.nome,
                    subgroup: expense.subgrupo
                        ? { id: expense.subgrupo.id, nome: expense.subgrupo.nome }
                        : null,
                    sourceLabel: expense.subgrupo?.nome ?? "Casa",
                    canEdit:
                        expense.criado_por_usuario_id === userId ||
                        ["LIDER", "ADMINISTRADOR"].includes(
                            expense.casa?.participacao.find(
                                (member) => member.usuario_id === userId
                            )?.papel ?? ""
                        ),
                    scope: "HOME",
                    recurrence: mapRecurrenceView(
                        expense.recorrencia,
                        expense.data_ocorrencia_original,
                        expense.criado_por_usuario_id === userId ||
                            ["LIDER", "ADMINISTRADOR"].includes(
                                expense.casa?.participacao.find(
                                    (member) => member.usuario_id === userId
                                )?.papel ?? ""
                            )
                    ),
                    paidBy: null,
                    paidAt: currentParticipation?.pago_em?.toISOString() ?? null,
                    paymentStatus: currentParticipation?.pago ? "PAID" : "PENDING",
                    proofs: expense.comprovante_pagamento.map((proof) => ({
                        id: proof.id,
                        url: proof.arquivo_url,
                        type: proof.tipo_arquivo,
                    })),
                    reminder: expense.lembrete[0]
                        ? {
                              id: expense.lembrete[0].id,
                              message:
                                  expense.lembrete[0].titulo === expense.descricao
                                      ? ""
                                      : expense.lembrete[0].titulo,
                              remindAt: expense.lembrete[0].lembrar_em.toISOString(),
                          }
                        : null,
                },
            ];
        });
    }
}

import { BadRequestException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { nextExpenseOccurrence } from "./expense-recurrence-calendar.js";
import { resolveSplits } from "./expense-splits.js";

/** Persistence and generation lifecycle for recurring expense series. */
export class ExpenseRecurrenceRepository {
    constructor(private readonly prisma: PrismaService) {}

    findExpenseRecurrence(id: string) {
        return this.prisma.recorrencia_despesa.findUnique({ where: { id } });
    }

    async hasActiveHomeMember(homeId: string, userId: string) {
        return Boolean(
            await this.prisma.participacao.findFirst({
                where: { casa_id: homeId, usuario_id: userId, data_saida: null },
                select: { id: true },
            })
        );
    }

    async updateExpenseRecurrence(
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
        return this.prisma.$transaction(async (transaction) => {
            const locked = await transaction.$queryRaw<{ id: string }[]>`
                SELECT id FROM recorrencia_despesa WHERE id = ${id}::uuid FOR UPDATE
            `;
            if (!locked.length) throw new NotFoundException("A repetição não está disponível.");
            const current = await transaction.recorrencia_despesa.findUnique({ where: { id } });
            if (!current) throw new NotFoundException("A repetição não está disponível.");
            if (current.encerrada_manualmente) {
                throw new BadRequestException("Esta repetição já foi encerrada.");
            }
            const amount = data.amount ?? current.valor_total.toFixed(2);
            let allocationConfig: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput =
                Prisma.DbNull;
            let strategy = current.estrategia_rateio;
            if (data.allocations !== undefined) {
                if (data.allocations === null) {
                    allocationConfig = Prisma.DbNull;
                    strategy = "IGUALITARIO";
                } else {
                    if (current.escopo !== "CASA" || !current.subgrupo_id) {
                        throw new BadRequestException(
                            "A divisão personalizada só está disponível em subgrupos."
                        );
                    }
                    const members = await transaction.membro_subgrupo.findMany({
                        where: {
                            subgrupo_id: current.subgrupo_id,
                            saiu_em: null,
                            participacao: { data_saida: null },
                        },
                        select: { participacao_id: true },
                    });
                    if (!members.length) {
                        throw new BadRequestException(
                            "Não há participantes ativos para validar a divisão."
                        );
                    }
                    resolveSplits(
                        amount,
                        members.map((member) => member.participacao_id),
                        data.allocations
                    );
                    allocationConfig = data.allocations as unknown as Prisma.InputJsonValue;
                    strategy = "PERSONALIZADO";
                }
            } else if (strategy === "PERSONALIZADO") {
                const members = await transaction.membro_subgrupo.findMany({
                    where: {
                        subgrupo_id: current.subgrupo_id ?? undefined,
                        saiu_em: null,
                        participacao: { data_saida: null },
                    },
                    select: { participacao_id: true },
                });
                const saved = Array.isArray(current.rateio_personalizado)
                    ? (current.rateio_personalizado as unknown as {
                          participationId: string;
                          amount: string;
                      }[])
                    : [];
                resolveSplits(
                    amount,
                    members.map((member) => member.participacao_id),
                    saved
                );
            }
            return transaction.recorrencia_despesa.update({
                where: { id },
                data: {
                    ...(data.description !== undefined ? { descricao: data.description } : {}),
                    ...(data.amount !== undefined
                        ? { valor_total: new Prisma.Decimal(data.amount.replace(",", ".")) }
                        : {}),
                    ...(data.endDate !== undefined
                        ? {
                              data_fim: data.endDate
                                  ? new Date(`${data.endDate}T00:00:00.000Z`)
                                  : null,
                          }
                        : {}),
                    ...(data.allocations !== undefined
                        ? { estrategia_rateio: strategy, rateio_personalizado: allocationConfig }
                        : {}),
                    ...(data.assumeResponsibility ? { responsavel_usuario_id: userId } : {}),
                    encerrada_em: null,
                    bloqueada_em: null,
                    motivo_bloqueio: null,
                },
            });
        });
    }

    async endExpenseRecurrence(id: string) {
        return this.prisma.$transaction(async (transaction) => {
            const locked = await transaction.$queryRaw<{ id: string }[]>`
                SELECT id FROM recorrencia_despesa WHERE id = ${id}::uuid FOR UPDATE
            `;
            if (!locked.length) throw new NotFoundException("A repetição não está disponível.");
            return transaction.recorrencia_despesa.updateMany({
                where: { id, encerrada_manualmente: false },
                data: {
                    encerrada_manualmente: true,
                    encerrada_em: new Date(),
                },
            });
        });
    }

    async generateDueExpenseRecurrences(throughDate: string, batchSize = 100) {
        const candidates = await this.prisma.recorrencia_despesa.findMany({
            where: {
                encerrada_manualmente: false,
                encerrada_em: null,
                proxima_data: { lte: new Date(`${throughDate}T00:00:00.000Z`) },
            },
            select: { id: true },
            orderBy: [{ proxima_data: "asc" }, { id: "asc" }],
            take: batchSize,
        });
        for (const candidate of candidates) {
            try {
                await this.generateExpenseRecurrence(candidate.id, throughDate, batchSize);
            } catch {
                await this.prisma.recorrencia_despesa.updateMany({
                    where: { id: candidate.id, encerrada_manualmente: false },
                    data: { bloqueada_em: new Date(), motivo_bloqueio: "GENERATION_FAILED" },
                });
            }
        }
    }

    private generateExpenseRecurrence(id: string, throughDate: string, batchSize: number) {
        return this.prisma.$transaction(async (transaction) => {
            const locked = await transaction.$queryRaw<{ id: string }[]>`
                SELECT id FROM recorrencia_despesa WHERE id = ${id}::uuid FOR UPDATE SKIP LOCKED
            `;
            if (!locked.length) return;
            const series = await transaction.recorrencia_despesa.findUnique({ where: { id } });
            if (!series || series.encerrada_manualmente || series.encerrada_em) return;
            const endDate = series.data_fim?.toISOString().slice(0, 10) ?? null;
            const block = async (reason: string) => {
                await transaction.recorrencia_despesa.update({
                    where: { id },
                    data: { bloqueada_em: new Date(), motivo_bloqueio: reason },
                });
            };
            if (series.escopo === "INDIVIDUAL") {
                const owner = series.usuario_id
                    ? await transaction.usuario.findFirst({
                          where: { id: series.usuario_id, excluido_em: null },
                          select: { id: true },
                      })
                    : null;
                if (!owner) {
                    await block("OWNER_UNAVAILABLE");
                    return;
                }
            } else {
                const home = series.casa_id
                    ? await transaction.casa.findFirst({
                          where: { id: series.casa_id, status: "ATIVA", excluido_em: null },
                          select: { id: true },
                      })
                    : null;
                if (!home) {
                    await transaction.recorrencia_despesa.update({
                        where: { id },
                        data: { encerrada_em: new Date(), motivo_bloqueio: "HOME_UNAVAILABLE" },
                    });
                    return;
                }
                const creatorActive = await transaction.participacao.findFirst({
                    where: {
                        casa_id: home.id,
                        usuario_id: series.criado_por_usuario_id,
                        data_saida: null,
                    },
                    select: { id: true },
                });
                const managerAssumed = series.responsavel_usuario_id
                    ? await transaction.participacao.findFirst({
                          where: {
                              casa_id: home.id,
                              usuario_id: series.responsavel_usuario_id,
                              data_saida: null,
                              papel: { in: ["LIDER", "ADMINISTRADOR"] },
                          },
                          select: { id: true },
                      })
                    : null;
                if (!creatorActive && !managerAssumed) {
                    await block("CREATOR_ACCESS_LOST");
                    return;
                }
            }

            let participationIds: string[] = [];
            if (series.escopo === "CASA" && series.casa_id) {
                if (series.subgrupo_id) {
                    const subgroup = await transaction.subgrupo.findFirst({
                        where: {
                            id: series.subgrupo_id,
                            casa_id: series.casa_id,
                            excluido_em: null,
                        },
                        select: {
                            membro_subgrupo: {
                                where: { saiu_em: null, participacao: { data_saida: null } },
                                select: { participacao_id: true },
                            },
                        },
                    });
                    if (!subgroup) {
                        await transaction.recorrencia_despesa.update({
                            where: { id },
                            data: {
                                encerrada_em: new Date(),
                                motivo_bloqueio: "SUBGROUP_UNAVAILABLE",
                            },
                        });
                        return;
                    }
                    participationIds = subgroup.membro_subgrupo.map(
                        (entry) => entry.participacao_id
                    );
                } else {
                    participationIds = (
                        await transaction.participacao.findMany({
                            where: { casa_id: series.casa_id, data_saida: null },
                            select: { id: true },
                            orderBy: { id: "asc" },
                        })
                    ).map((member) => member.id);
                }
                if (participationIds.length === 0) {
                    await block("NO_ACTIVE_PARTICIPANTS");
                    return;
                }
            }

            for (let generated = 0; generated < batchSize; generated += 1) {
                const date = series.proxima_data.toISOString().slice(0, 10);
                if (date > throughDate) break;
                if (endDate && date > endDate) {
                    await transaction.recorrencia_despesa.update({
                        where: { id },
                        data: {
                            encerrada_em: new Date(),
                            bloqueada_em: null,
                            motivo_bloqueio: null,
                        },
                    });
                    return;
                }
                const existingOccurrence = await transaction.despesa.findFirst({
                    where: {
                        recorrencia_id: id,
                        data_ocorrencia_original: new Date(`${date}T00:00:00.000Z`),
                    },
                    select: { id: true },
                });
                if (!existingOccurrence) {
                    let splits: { participationId: string; value: string }[] = [];
                    if (series.escopo === "CASA") {
                        try {
                            const customAllocations =
                                series.estrategia_rateio === "PERSONALIZADO" &&
                                Array.isArray(series.rateio_personalizado)
                                    ? (series.rateio_personalizado as unknown as {
                                          participationId: string;
                                          amount: string;
                                      }[])
                                    : undefined;
                            splits = resolveSplits(
                                series.valor_total.toFixed(2),
                                participationIds,
                                customAllocations
                            );
                        } catch {
                            await block("ALLOCATION_INVALID");
                            return;
                        }
                    }
                    const expense = await transaction.despesa.create({
                        data: {
                            escopo: series.escopo,
                            casa_id: series.casa_id,
                            usuario_id: series.usuario_id,
                            criado_por_usuario_id: series.criado_por_usuario_id,
                            subgrupo_id: series.subgrupo_id,
                            recorrencia_id: id,
                            data_ocorrencia_original: new Date(`${date}T00:00:00.000Z`),
                            descricao: series.descricao,
                            valor_total: series.valor_total,
                            tipo: "VARIAVEL",
                            estrategia_rateio: series.estrategia_rateio,
                            data_vencimento: new Date(`${date}T00:00:00.000Z`),
                            status: "ABERTA",
                            quitada_em: null,
                            pago_por_participacao_id: null,
                        },
                    });
                    if (splits.length) {
                        await transaction.rateio_despesa.createMany({
                            data: splits.map((split) => ({
                                despesa_id: expense.id,
                                participacao_id: split.participationId,
                                valor_devido: new Prisma.Decimal(split.value),
                            })),
                        });
                    }
                }
                const nextIndex = series.proximo_indice + 1;
                const nextDate = nextExpenseOccurrence(
                    series.data_inicio,
                    series.frequencia,
                    nextIndex
                );
                await transaction.recorrencia_despesa.update({
                    where: { id },
                    data: {
                        proximo_indice: nextIndex,
                        proxima_data: new Date(`${nextDate}T00:00:00.000Z`),
                        bloqueada_em: null,
                        motivo_bloqueio: null,
                    },
                });
                series.proximo_indice = nextIndex;
                series.proxima_data = new Date(`${nextDate}T00:00:00.000Z`);
            }
            if (endDate && series.proxima_data.toISOString().slice(0, 10) > endDate) {
                await transaction.recorrencia_despesa.update({
                    where: { id },
                    data: { encerrada_em: new Date(), bloqueada_em: null, motivo_bloqueio: null },
                });
            }
        });
    }
}

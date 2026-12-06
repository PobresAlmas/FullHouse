import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateExpenseSubgroupDto } from "./dto/create-expense-subgroup.dto.js";

/** Reads and writes household expenses, subgroups, and their member access. */
export class ExpenseHouseRepository {
    constructor(private readonly prisma: PrismaService) {}

    findAvailableHomes(userId: string) {
        return this.prisma.casa.findMany({
            where: {
                status: "ATIVA",
                excluido_em: null,
                participacao: { some: { usuario_id: userId, data_saida: null } },
            },
            select: { id: true, nome: true },
            orderBy: { nome: "asc" },
        });
    }

    findActiveHomeMembers(homeId: string) {
        return this.prisma.participacao.findMany({
            where: { casa_id: homeId, data_saida: null },
            select: {
                id: true,
                usuario: { select: { nome: true, apelido: true } },
            },
            orderBy: [{ usuario: { nome: "asc" } }, { id: "asc" }],
        });
    }

    async hasParticipationInHome(homeId: string, participationId: string) {
        const participation = await this.prisma.participacao.findFirst({
            where: { id: participationId, casa_id: homeId },
            select: { id: true },
        });
        return participation !== null;
    }

    async hasVisibleSubgroup(homeId: string, subgroupId: string, userId: string) {
        const subgroup = await this.prisma.subgrupo.findFirst({
            where: {
                id: subgroupId,
                casa_id: homeId,
                excluido_em: null,
                OR: [
                    {
                        membro_subgrupo: {
                            some: {
                                saiu_em: null,
                                participacao: { usuario_id: userId, data_saida: null },
                            },
                        },
                    },
                    { participacao: { usuario_id: userId, data_saida: null } },
                ],
            },
            select: { id: true },
        });
        return subgroup !== null;
    }

    findInsightsExpenses(
        homeId: string,
        userId: string,
        from: string,
        to: string,
        subgroupId?: string
    ) {
        return this.prisma.despesa.findMany({
            where: {
                casa_id: homeId,
                escopo: "CASA",
                status: { not: "CANCELADA" },
                data_vencimento: {
                    gte: new Date(`${from}T00:00:00.000Z`),
                    lte: new Date(`${to}T00:00:00.000Z`),
                },
                ...(subgroupId ? { subgrupo_id: subgroupId } : {}),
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
                                    {
                                        participacao: {
                                            usuario_id: userId,
                                            data_saida: null,
                                        },
                                    },
                                ],
                            },
                        },
                    },
                ],
            },
            select: {
                id: true,
                descricao: true,
                valor_total: true,
                data_vencimento: true,
                status: true,
                participacao: {
                    select: {
                        id: true,
                        data_saida: true,
                        usuario: { select: { nome: true, apelido: true } },
                    },
                },
                subgrupo: { select: { id: true, nome: true } },
                rateio_despesa: {
                    orderBy: [{ participacao: { usuario: { nome: "asc" } } }, { id: "asc" }],
                    select: {
                        id: true,
                        participacao_id: true,
                        valor_devido: true,
                        pago: true,
                        participacao: {
                            select: {
                                id: true,
                                data_saida: true,
                                usuario: { select: { nome: true, apelido: true } },
                            },
                        },
                    },
                },
            },
            orderBy: [{ data_vencimento: "asc" }, { id: "asc" }],
        });
    }

    createSubgroup(data: CreateExpenseSubgroupDto, creatorParticipationId: string) {
        return this.prisma.$transaction(async (transaction) => {
            const home = await transaction.casa.findFirst({
                where: {
                    id: data.homeId,
                    status: "ATIVA",
                    excluido_em: null,
                    participacao: {
                        some: { id: creatorParticipationId, data_saida: null },
                    },
                },
                select: { id: true, nome: true },
            });
            if (!home) throw new NotFoundException("A residência não está disponível.");

            if (new Set(data.memberIds).size !== data.memberIds.length) {
                throw new BadRequestException("Não repita participantes no subgrupo.");
            }

            const members = await transaction.participacao.findMany({
                where: {
                    id: { in: data.memberIds },
                    casa_id: data.homeId,
                    data_saida: null,
                },
                select: {
                    id: true,
                    usuario: { select: { nome: true, apelido: true } },
                },
            });
            if (members.length !== data.memberIds.length) {
                throw new BadRequestException(
                    "Selecione somente moradores ativos desta residência."
                );
            }

            const subgroup = await transaction.subgrupo.create({
                data: {
                    casa_id: home.id,
                    nome: data.name.trim(),
                    criado_por_participacao_id: creatorParticipationId,
                },
                select: { id: true, nome: true },
            });
            await transaction.membro_subgrupo.createMany({
                data: data.memberIds.map((participationId) => ({
                    subgrupo_id: subgroup.id,
                    participacao_id: participationId,
                })),
            });

            return {
                id: subgroup.id,
                name: subgroup.nome,
                homeId: home.id,
                homeName: home.nome,
                members: members.map((member) => member.usuario.apelido || member.usuario.nome),
                memberIds: members.map((member) => member.id),
                memberDetails: members.map((member) => ({
                    id: member.id,
                    name: member.usuario.apelido || member.usuario.nome,
                })),
                canEdit: true,
            };
        });
    }

    async updateSubgroup(id: string, userId: string, data: CreateExpenseSubgroupDto) {
        return this.prisma.$transaction(async (transaction) => {
            const subgroup = await transaction.subgrupo.findFirst({
                where: {
                    id,
                    excluido_em: null,
                    casa: {
                        status: "ATIVA",
                        excluido_em: null,
                        participacao: { some: { usuario_id: userId, data_saida: null } },
                    },
                },
                select: {
                    id: true,
                    casa_id: true,
                    criado_por_participacao_id: true,
                    participacao: { select: { usuario_id: true } },
                },
            });
            if (!subgroup) throw new NotFoundException("O subgrupo não está disponível.");
            if (subgroup.participacao.usuario_id !== userId) {
                throw new ForbiddenException("Somente quem criou o subgrupo pode editá-lo.");
            }
            if (subgroup.casa_id !== data.homeId) {
                throw new BadRequestException(
                    "O subgrupo não pode ser transferido para outra residência."
                );
            }
            if (new Set(data.memberIds).size !== data.memberIds.length) {
                throw new BadRequestException("Não repita participantes no subgrupo.");
            }
            const members = await transaction.participacao.findMany({
                where: {
                    id: { in: data.memberIds },
                    casa_id: subgroup.casa_id,
                    data_saida: null,
                },
                select: { id: true, usuario: { select: { nome: true, apelido: true } } },
            });
            if (members.length !== data.memberIds.length) {
                throw new BadRequestException(
                    "Selecione somente moradores ativos desta residência."
                );
            }

            await transaction.subgrupo.update({
                where: { id },
                data: { nome: data.name.trim() },
            });
            const now = new Date();
            await transaction.membro_subgrupo.updateMany({
                where: {
                    subgrupo_id: id,
                    saiu_em: null,
                    participacao_id: { notIn: data.memberIds },
                },
                data: { saiu_em: now },
            });
            for (const memberId of data.memberIds) {
                await transaction.membro_subgrupo.upsert({
                    where: {
                        subgrupo_id_participacao_id: {
                            subgrupo_id: id,
                            participacao_id: memberId,
                        },
                    },
                    create: { subgrupo_id: id, participacao_id: memberId },
                    update: { saiu_em: null, entrou_em: now },
                });
            }

            const home = await transaction.casa.findUniqueOrThrow({
                where: { id: subgroup.casa_id },
                select: { nome: true },
            });
            return {
                id,
                name: data.name.trim(),
                homeId: subgroup.casa_id,
                homeName: home.nome,
                members: members.map((member) => member.usuario.apelido || member.usuario.nome),
                memberIds: members.map((member) => member.id),
                memberDetails: members.map((member) => ({
                    id: member.id,
                    name: member.usuario.apelido || member.usuario.nome,
                })),
                canEdit: true,
            };
        });
    }

    async deleteSubgroup(id: string, userId: string) {
        const subgroup = await this.prisma.subgrupo.findFirst({
            where: {
                id,
                excluido_em: null,
                casa: {
                    status: "ATIVA",
                    excluido_em: null,
                    participacao: { some: { usuario_id: userId, data_saida: null } },
                },
            },
            select: {
                id: true,
                participacao: { select: { usuario_id: true } },
            },
        });
        if (!subgroup) throw new NotFoundException("O subgrupo não está disponível.");
        if (subgroup.participacao.usuario_id !== userId) {
            throw new ForbiddenException("Somente quem criou o subgrupo pode excluí-lo.");
        }

        await this.prisma.subgrupo.update({
            where: { id },
            data: { excluido_em: new Date() },
        });
        return { id, deleted: true };
    }

    findHomeForUser(homeId: string, userId: string) {
        return this.prisma.casa.findFirst({
            where: {
                id: homeId,
                status: "ATIVA",
                excluido_em: null,
                participacao: { some: { usuario_id: userId, data_saida: null } },
            },
            select: {
                id: true,
                participacao: {
                    where: { usuario_id: userId, data_saida: null },
                    select: { id: true },
                    take: 1,
                },
            },
        });
    }

    findAvailableSubgroups(userId: string) {
        return this.prisma.subgrupo.findMany({
            where: {
                excluido_em: null,
                casa: {
                    status: "ATIVA",
                    participacao: {
                        some: { usuario_id: userId, data_saida: null },
                    },
                },
                OR: [
                    {
                        membro_subgrupo: {
                            some: {
                                saiu_em: null,
                                participacao: { usuario_id: userId, data_saida: null },
                            },
                        },
                    },
                    { participacao: { usuario_id: userId, data_saida: null } },
                ],
            },
            select: {
                id: true,
                nome: true,
                casa: { select: { id: true, nome: true } },
                membro_subgrupo: {
                    where: { saiu_em: null, participacao: { data_saida: null } },
                    select: {
                        participacao_id: true,
                        participacao: {
                            select: { usuario: { select: { nome: true, apelido: true } } },
                        },
                    },
                },
            },
            orderBy: [{ nome: "asc" }],
        });
    }

    findAllSubgroupsForUser(userId: string) {
        return this.prisma.subgrupo.findMany({
            where: {
                excluido_em: null,
                casa: {
                    status: "ATIVA",
                    excluido_em: null,
                    participacao: { some: { usuario_id: userId, data_saida: null } },
                },
            },
            select: {
                id: true,
                nome: true,
                casa: { select: { id: true, nome: true } },
                participacao: { select: { usuario_id: true } },
                membro_subgrupo: {
                    where: { saiu_em: null, participacao: { data_saida: null } },
                    select: {
                        participacao_id: true,
                        participacao: {
                            select: { usuario: { select: { nome: true, apelido: true } } },
                        },
                    },
                    orderBy: [{ entrou_em: "asc" }],
                },
            },
            orderBy: [{ casa: { nome: "asc" } }, { nome: "asc" }],
        });
    }

    findSubgroupForUser(subgroupId: string, userId: string) {
        return this.prisma.subgrupo.findFirst({
            where: {
                id: subgroupId,
                excluido_em: null,
                casa: {
                    participacao: {
                        some: { usuario_id: userId, data_saida: null },
                    },
                },
                OR: [
                    {
                        membro_subgrupo: {
                            some: {
                                saiu_em: null,
                                participacao: { usuario_id: userId, data_saida: null },
                            },
                        },
                    },
                    { participacao: { usuario_id: userId, data_saida: null } },
                    {
                        casa: {
                            participacao: {
                                some: {
                                    usuario_id: userId,
                                    data_saida: null,
                                    papel: { in: ["LIDER", "ADMINISTRADOR"] },
                                },
                            },
                        },
                    },
                ],
            },
            select: {
                id: true,
                casa_id: true,
                membro_subgrupo: {
                    where: {
                        saiu_em: null,
                        participacao: { usuario_id: userId, data_saida: null },
                    },
                    select: { participacao_id: true },
                    take: 1,
                },
            },
        });
    }
}

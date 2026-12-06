import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import type { TextSizePreference } from "./dto/text-size.dto.js";

@Injectable()
export class UserRepository {
    constructor(private readonly prisma: PrismaService) {}

    findAll() {
        return this.prisma.usuario.findMany();
    }

    findByEmail(email: string) {
        return this.prisma.usuario.findUnique({
            where: { email },
        });
    }

    findById(id: string) {
        return this.prisma.usuario.findUnique({ where: { id } });
    }

    create(data: {
        nome: string;
        apelido?: string;
        email: string;
        senha_hash: string;
        codigo_pessoal: string;
    }) {
        return this.prisma.usuario.create({ data });
    }

    update(id: string, data: Prisma.usuarioUpdateInput) {
        return this.prisma.usuario.update({
            where: { id },
            data,
        });
    }

    getHomeTaskPeriod(id: string) {
        return this.prisma.usuario.findUnique({
            where: { id },
            select: { periodo_tarefas_home: true },
        });
    }

    updateHomeTaskPeriod(id: string, period: "DAY" | "WEEK" | "MONTH") {
        return this.prisma.usuario.update({
            where: { id },
            data: { periodo_tarefas_home: period },
            select: { periodo_tarefas_home: true },
        });
    }

    getTextSize(id: string) {
        return this.prisma.usuario.findUnique({
            where: { id },
            select: { tamanho_texto: true },
        });
    }

    updateTextSize(id: string, textSize: TextSizePreference) {
        return this.prisma.usuario.update({
            where: { id },
            data: { tamanho_texto: textSize },
            select: { tamanho_texto: true },
        });
    }

    recordFailedLogin(userId: string, maxAttempts: number, lockDurationMs: number) {
        return this.prisma.$transaction(async (transaction) => {
            const user = await transaction.usuario.update({
                where: { id: userId },
                data: { falhas_login: { increment: 1 } },
                select: { falhas_login: true },
            });

            if (user.falhas_login >= maxAttempts) {
                return transaction.usuario.update({
                    where: { id: userId },
                    data: { login_bloqueado_ate: new Date(Date.now() + lockDurationMs) },
                });
            }

            return user;
        });
    }

    clearLoginFailures(userId: string) {
        return this.prisma.usuario.update({
            where: { id: userId },
            data: { falhas_login: 0, login_bloqueado_ate: null },
        });
    }

    clearExpiredLoginLock(userId: string, now: Date) {
        return this.prisma.usuario.updateMany({
            where: { id: userId, login_bloqueado_ate: { lte: now } },
            data: { falhas_login: 0, login_bloqueado_ate: null },
        });
    }
}

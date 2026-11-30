import { BadRequestException } from "@nestjs/common";

export function splitAmountInCents(amount: string, participationIds: string[]) {
    const [whole, fraction = ""] = amount.replace(",", ".").split(".");
    const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
    const members = [...participationIds].sort();
    const count = BigInt(members.length);
    const base = cents / count;
    const remainder = Number(cents % count);

    return members.map((participationId, index) => {
        const memberCents = base + (index < remainder ? 1n : 0n);
        const value = `${memberCents / 100n}.${String(memberCents % 100n).padStart(2, "0")}`;
        return { participationId, value };
    });
}

export function resolveSplits(
    totalAmount: string,
    participationIds: string[],
    customAllocations?: { participationId: string; amount: string }[]
) {
    if (!customAllocations) return splitAmountInCents(totalAmount, participationIds);

    const expected = new Set(participationIds);
    const provided = new Set(customAllocations.map((allocation) => allocation.participationId));
    if (
        customAllocations.length !== participationIds.length ||
        provided.size !== customAllocations.length ||
        [...expected].some((id) => !provided.has(id))
    ) {
        throw new BadRequestException(
            "Informe exatamente uma divisão para cada participante ativo do subgrupo."
        );
    }

    const toCents = (value: string) => {
        const [whole, fraction = ""] = value.replace(",", ".").split(".");
        return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
    };
    const totalCents = toCents(totalAmount);
    const allocatedCents = customAllocations.reduce(
        (sum, allocation) => sum + toCents(allocation.amount),
        0n
    );
    if (allocatedCents !== totalCents) {
        throw new BadRequestException(
            "A soma das partes deve ser igual ao valor total da despesa."
        );
    }
    return customAllocations.map(({ participationId, amount }) => {
        const cents = toCents(amount);
        return {
            participationId,
            value: `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`,
        };
    });
}

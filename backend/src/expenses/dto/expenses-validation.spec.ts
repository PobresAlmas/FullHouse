import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateExpenseDto } from "./create-expense.dto.js";
import { UpdateExpenseDto } from "./update-expense.dto.js";
import { UpdateExpenseRecurrenceDto } from "./update-expense-recurrence.dto.js";

describe("expense recurrence DTO validation", () => {
    const base = {
        description: "Internet",
        amount: "89.90",
        date: "2027-01-31",
        paymentStatus: "PENDING",
    };

    it("accepts a valid monthly recurrence and an omitted end date", async () => {
        const dto = plainToInstance(CreateExpenseDto, {
            ...base,
            recurrence: { frequency: "MONTHLY" },
        });
        await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it.each([
        { frequency: "DAILY" },
        { frequency: "MONTHLY", endDate: "2027-02-30" },
        { frequency: "MONTHLY", endDate: "bad" },
    ])("rejects an invalid recurrence configuration: %j", async (recurrence) => {
        const dto = plainToInstance(CreateExpenseDto, { ...base, recurrence });
        await expect(validate(dto)).resolves.not.toHaveLength(0);
    });

    it("keeps recurrence outside the occurrence update contract", async () => {
        const update = plainToInstance(UpdateExpenseDto, { ...base, recurrence: null });
        const errors = await validate(update, { whitelist: true, forbidNonWhitelisted: true });
        expect(errors.some((error) => error.property === "recurrence")).toBe(true);
    });

    it("allows clearing an end date and supports explicit manager takeover", async () => {
        const dto = plainToInstance(UpdateExpenseRecurrenceDto, {
            endDate: null,
            assumeResponsibility: true,
        });
        await expect(validate(dto)).resolves.toHaveLength(0);
    });
});

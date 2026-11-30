import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ExpensesRepository } from "./expenses.repository.js";
import { businessMonthEnd } from "./expense-recurrence-calendar.js";

@Injectable()
export class ExpenseRecurrenceWorker implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(ExpenseRecurrenceWorker.name);
    private timer: ReturnType<typeof setInterval> | undefined;
    private running = false;

    constructor(private readonly repository: ExpensesRepository) {}

    onModuleInit() {
        void this.run();
        this.timer = setInterval(() => void this.run(), 15 * 60 * 1000);
        this.timer.unref?.();
    }

    onModuleDestroy() {
        if (this.timer) clearInterval(this.timer);
    }

    private async run() {
        if (this.running) return;
        this.running = true;
        try {
            await this.repository.generateDueExpenseRecurrences(businessMonthEnd(), 100);
        } catch (error) {
            this.logger.error(
                "Falha ao processar séries de despesas recorrentes",
                error instanceof Error ? error.stack : String(error),
            );
        } finally {
            this.running = false;
        }
    }
}

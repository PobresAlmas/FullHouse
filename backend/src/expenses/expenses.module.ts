import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { ExpensesController } from "./expenses.controller.js";
import { ExpensesRepository } from "./expenses.repository.js";
import { ExpensesService } from "./expenses.service.js";
import { ResidencesModule } from "../residences/residences.module.js";
import { StorageModule } from "../storage/storage.module.js";
import { ExpenseRecurrenceWorker } from "./expense-recurrence.worker.js";

@Module({
    imports: [PrismaModule, ResidencesModule, StorageModule],
    controllers: [ExpensesController],
    providers: [ExpensesRepository, ExpensesService, ExpenseRecurrenceWorker],
})
export class ExpensesModule {}

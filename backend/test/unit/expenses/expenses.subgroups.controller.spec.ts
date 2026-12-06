import { ExpensesController } from "../../../src/expenses/expenses.controller.js";

describe("ExpensesController.deleteSubgroup", () => {
    it("forwards the subgroup ID and authenticated user to the authorized service", async () => {
        const expensesService = {
            deleteSubgroup: vi.fn().mockResolvedValue({ id: "group-id", deleted: true }),
        };
        const controller = new ExpensesController(expensesService as never);

        await expect(controller.deleteSubgroup("group-id", { id: "user-id" })).resolves.toEqual({
            id: "group-id",
            deleted: true,
        });
        expect(expensesService.deleteSubgroup).toHaveBeenCalledWith("group-id", "user-id");
    });
});

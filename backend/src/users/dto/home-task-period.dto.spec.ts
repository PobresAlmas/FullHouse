import { validate } from "class-validator";
import { HomeTaskPeriod, UpdateHomeTaskPeriodDto } from "./home-task-period.dto.js";

describe("UpdateHomeTaskPeriodDto", () => {
    it.each(Object.values(HomeTaskPeriod))("accepts %s", async (period) => {
        const dto = Object.assign(new UpdateHomeTaskPeriodDto(), { period });
        await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it("rejects values outside the supported periods", async () => {
        const dto = Object.assign(new UpdateHomeTaskPeriodDto(), { period: "YEAR" });
        await expect(validate(dto)).resolves.not.toHaveLength(0);
    });
});

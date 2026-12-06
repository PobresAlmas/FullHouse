import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { TextSizePreference, UpdateTextSizeDto } from "./text-size.dto.js";

describe("UpdateTextSizeDto", () => {
    it.each(Object.values(TextSizePreference))("accepts %s", async (textSize) => {
        const dto = plainToInstance(UpdateTextSizeDto, { textSize });
        await expect(validate(dto)).resolves.toHaveLength(0);
    });

    it.each(["SMALL", "large", "150%", ""])("rejects unsupported value %s", async (textSize) => {
        const dto = plainToInstance(UpdateTextSizeDto, { textSize });
        await expect(validate(dto)).resolves.not.toHaveLength(0);
    });
});

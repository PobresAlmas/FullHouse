import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreatePetDto } from "./create-pet.dto.js";
import { UpdatePetDto } from "./update-pet.dto.js";

describe("pet species DTO validation", () => {
    it("trims and accepts a valid custom species on create and update", async () => {
        const create = plainToInstance(CreatePetDto, {
            name: "Nina", species: "  Hamster  ", isCustomSpecies: true,
        });
        const update = plainToInstance(UpdatePetDto, {
            species: "  Coelho  ", isCustomSpecies: false,
        });
        expect(create.species).toBe("Hamster");
        expect(update.species).toBe("Coelho");
        expect(await validate(create)).toHaveLength(0);
        expect(await validate(update)).toHaveLength(0);
    });

    it("rejects invalid marker types, blank species, and species over 100 characters", async () => {
        const badMarker = plainToInstance(CreatePetDto, {
            name: "Nina", species: "Hamster", isCustomSpecies: "true",
        });
        const blank = plainToInstance(UpdatePetDto, { species: "   ", isCustomSpecies: true });
        const tooLong = plainToInstance(CreatePetDto, {
            name: "Nina", species: "x".repeat(101), isCustomSpecies: true,
        });
        expect(await validate(badMarker)).not.toHaveLength(0);
        expect(await validate(blank)).not.toHaveLength(0);
        expect(await validate(tooLong)).not.toHaveLength(0);
    });
});
